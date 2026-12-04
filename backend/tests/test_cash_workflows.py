from datetime import timedelta
from decimal import Decimal
from uuid import uuid4

from app.api.v1 import cash_workflows

from .test_invoice_api import _auth_headers, _register_and_login
from .test_settlement_api import API, balance, document, ledger, settle  # noqa: F401


WORKFLOWS = f'{API}/cash-workflows'


def business_id(client, headers):
    return client.get(f'{API}/businesses/', headers=headers).json()[0]['id']


def test_assignment_and_promise_are_private_and_not_payments(client, ledger):
    headers, account, _ = ledger
    scoped = business_id(client, headers)
    invoice = document(client, ledger)
    path = f'{WORKFLOWS}/invoices/{invoice}'
    name = f'other{uuid4().hex[:8]}'
    other = _auth_headers(_register_and_login(client, name, f'{name}@example.com'))
    promise = {'promise_date': cash_workflows.today().isoformat(), 'note': 'Confirmed by phone'}
    assert client.put(f'{path}/promise', headers=other, json=promise).status_code == 404
    assert client.put(f'{path}/business', headers=headers, json={'business_id': business_id(client, other)}).status_code == 404
    assert client.put(f'{path}/business', headers=headers, json={'business_id': scoped}).status_code == 200
    assert client.put(f'{path}/promise', headers=headers, json=promise).status_code == 200
    invoice_data = client.get(f'{API}/invoices/{invoice}', headers=headers).json()
    assert invoice_data['business_id'] == scoped
    assert invoice_data['promise_date'] == promise['promise_date']
    assert invoice_data['promise_note'] == promise['note']
    assert invoice_data['status'] != 'paid'
    assert balance(client, ledger) == Decimal(1000)


def test_multi_transaction_reconciliation_and_immutable_week(client, ledger, monkeypatch):
    headers, account, _ = ledger
    first = settle(client, ledger, document(client, ledger, 'received', '200'), 'received').json()['settlement_transaction_id']
    second = settle(client, ledger, document(client, ledger, 'received', '300'), 'received').json()['settlement_transaction_id']
    start = cash_workflows.today()
    csv = f'date,amount,type,description\n{start},5000,income,Paper sales\n'.encode()
    preview = client.post(f'{WORKFLOWS}/statement-preview?account_id={account}&unit=IRR', headers=headers, files={'file': ('bank.csv', csv)})
    assert preview.status_code == 200, preview.text
    proposal = preview.json()['rows'][0]
    assert Decimal(proposal['row']['amount']) == Decimal(500)
    assert proposal['groups'] == [sorted([first, second])]
    assert all(candidate['check_id'] for candidate in proposal['candidates'])
    path = f'{WORKFLOWS}/accounts/{account}/confirm-statement'
    assert client.post(path, headers=headers, json={'row': proposal['row'], 'transaction_ids': [first]}).status_code == 409
    confirmation = {'row': proposal['row'], 'transaction_ids': [first, second]}
    assert client.post(path, headers=headers, json=confirmation).status_code == 200
    assert client.post(path, headers=headers, json=confirmation).status_code == 409
    assert balance(client, ledger) == Decimal(1500)
    assert len(client.get(f'{API}/transactions/', headers=headers).json()) == 2

    path = f'{WORKFLOWS}/businesses/{business_id(client, headers)}/snapshots'
    plan = {'start': start.isoformat(), 'source': 'invoices', 'days': [
        {'day': (start + timedelta(days=index)).isoformat(), 'inflow': 450 if index == 0 else 0, 'outflow': 0}
        for index in range(7)
    ]}
    monkeypatch.setattr(cash_workflows, 'today', lambda: start - timedelta(days=1))
    saved = client.post(path, headers=headers, json=plan)
    assert saved.status_code == 201, saved.text
    detail = f'{path}/{saved.json()["id"]}'
    assert client.get(detail, headers=headers).json()['rows'] == []
    monkeypatch.setattr(cash_workflows, 'today', lambda: start + timedelta(days=8))
    result = client.get(detail, headers=headers).json()
    assert result['completed_days'] == 7
    assert result['match_count'] == 1
    assert Decimal(result['rows'][0]['inflow_difference']) == 50
    assert result['rows'][0]['entries'][0]['description'] == 'Paper sales'
