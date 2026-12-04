"""Owner-scoped planning and explicit statement reconciliation (no ledger posting)."""
import csv
import hashlib
import io
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from itertools import combinations
from typing import Annotated, Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.dependencies import get_current_user
from app.models.account import Account
from app.models.business import Business
from app.models.cash_workflows import ForecastSnapshot, StatementMatch, StatementTransaction
from app.models.check import Check
from app.models.invoice import Invoice, InvoiceStatus
from app.models.transaction import Transaction
from app.models.user import User

router = APIRouter()
TEHRAN = ZoneInfo('Asia/Tehran')
Money = Annotated[Decimal, Field(ge=0, max_digits=14, decimal_places=2)]


def today():
    return datetime.now(TEHRAN).date()


def business(db, user, business_id):
    if not db.query(Business).filter_by(id=business_id, owner_id=user.id).first():
        raise HTTPException(404, 'Business not found')


class Assignment(BaseModel):
    business_id: int | None


class Promise(BaseModel):
    promise_date: date | None
    note: str = Field(default='', max_length=500)


def owned_invoice(db, user, invoice_id):
    invoice = db.query(Invoice).filter_by(id=invoice_id, user_id=user.id).with_for_update().first()
    if not invoice:
        raise HTTPException(404, 'Invoice not found')
    if invoice.status not in (InvoiceStatus.ISSUED, InvoiceStatus.OVERDUE):
        raise HTTPException(409, 'Invoice is not open')
    return invoice


@router.put('/invoices/{invoice_id}/business')
def assign(invoice_id: int, data: Assignment, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if data.business_id is not None:
        business(db, user, data.business_id)
    invoice = owned_invoice(db, user, invoice_id)
    invoice.business_id = data.business_id
    db.commit()
    return {'business_id': data.business_id}


@router.put('/invoices/{invoice_id}/promise')
def promise(invoice_id: int, data: Promise, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    invoice = owned_invoice(db, user, invoice_id)
    if data.promise_date and data.promise_date < today():
        raise HTTPException(422, 'Promise must be today or later')
    invoice.promise_date = data.promise_date
    invoice.promise_note = (data.note.strip() or None) if data.promise_date else None
    db.commit()
    return {'promise_date': invoice.promise_date, 'note': invoice.promise_note}


class StatementRow(BaseModel):
    day: date
    amount: Money
    direction: Literal['income', 'expense']
    description: str = Field(default='', max_length=500)

    def fingerprint(self):
        return hashlib.sha256(f'{self.day}|{self.amount:.2f}|{self.direction}|{self.description.strip()}'.encode()).hexdigest()


class Confirmation(BaseModel):
    row: StatementRow
    transaction_ids: list[int] = Field(min_length=1, max_length=20)
    window_days: int = Field(default=3, ge=0, le=30)


def owned_cash(db, user, account_id):
    account = db.query(Account).filter_by(id=account_id, user_id=user.id).first()
    if not account:
        raise HTTPException(404, 'Account not found')
    if account.currency != 'IRT' or account.account_type.value not in ('checking', 'savings', 'other'):
        raise HTTPException(422, 'A toman cash account is required')
    return account


def transaction_day(tx):
    return (tx.date if tx.date.tzinfo else tx.date.replace(tzinfo=timezone.utc)).astimezone(TEHRAN).date()


def eligible(tx, row, window_days):
    return tx.transaction_type.value == row.direction and abs((transaction_day(tx) - row.day).days) <= window_days


@router.post('/statement-preview')
async def statement_preview(account_id: int, file: UploadFile = File(...), unit: Literal['IRT', 'IRR'] = 'IRT',
                            user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    owned_cash(db, user, account_id)
    content = await file.read(512_001)
    if len(content) > 512_000:
        raise HTTPException(413, 'Statement too large')
    parsed = []
    errors = []
    try:
        reader = csv.DictReader(io.StringIO(content.decode('utf-8-sig')))
        if not {'date', 'amount', 'type'} <= set(reader.fieldnames or []):
            raise HTTPException(422, 'Required headers: date, amount, type')
        for index, raw in enumerate(reader, 2):
            if index > 501:
                raise HTTPException(422, 'At most 500 statement rows')
            try:
                original = Decimal(raw['amount'] or '')
                if not original.is_finite() or original <= 0 or original >= 10**13:
                    raise ValueError('Invalid amount')
                row = StatementRow(day=raw['date'], amount=original / (10 if unit == 'IRR' else 1),
                                   direction=(raw['type'] or '').strip(), description=(raw.get('description') or '').strip())
                if row.day > today():
                    raise ValueError('Future bank row')
                parsed.append((index, row, original))
            except (ValueError, InvalidOperation):
                errors.append(index)
    except (UnicodeError, csv.Error) as exc:
        raise HTTPException(422, 'Invalid UTF-8 CSV') from exc
    if not parsed:
        return {'rows': [], 'errors': errors}
    low = min(row.day for _, row, _ in parsed) - timedelta(days=4)
    high = max(row.day for _, row, _ in parsed) + timedelta(days=4)
    matches = db.query(StatementMatch.fingerprint).filter_by(account_id=account_id).filter(StatementMatch.day.between(low, high))
    confirmed = {item[0] for item in matches}
    linked = db.query(StatementTransaction.transaction_id)
    candidates = db.query(Transaction).filter_by(user_id=user.id, account_id=account_id).filter(
        Transaction.date >= low, Transaction.date < high, ~Transaction.id.in_(linked.statement)
    ).order_by(Transaction.date, Transaction.id).limit(2001).all()
    if len(candidates) > 2000:
        raise HTTPException(422, 'Use a smaller statement date range')
    check_ids = dict(db.query(Check.settlement_transaction_id, Check.id).filter_by(user_id=user.id, account_id=account_id))
    seen = set()
    duplicate = set()
    for _, row, _ in parsed:
        fingerprint = row.fingerprint()
        if fingerprint in seen:
            duplicate.add(fingerprint)
        seen.add(fingerprint)
    results = []
    for index, row, original in parsed:
        fingerprint = row.fingerprint()
        options = [tx for tx in candidates if tx.amount <= row.amount and eligible(tx, row, 3)]
        groups = []
        # Bounded automatic suggestions; full manual grouping uses the eligible list.
        for group in ([tx] for tx in options if tx.amount == row.amount):
            groups.append([tx.id for tx in group])
            if len(groups) == 10:
                break
        if len(options) <= 80 and len(groups) < 10:
            for left, right in combinations(options, 2):
                if left.amount + right.amount == row.amount:
                    groups.append([left.id, right.id])
                    if len(groups) == 10:
                        break
        results.append({'index': index, 'row': row, 'original': str(original), 'confirmed': fingerprint in confirmed,
                        'duplicate': fingerprint in duplicate, 'groups': groups,
                        'candidates': [{'id': tx.id, 'amount': str(tx.amount), 'day': transaction_day(tx),
                                        'check_id': check_ids.get(tx.id)} for tx in options]})
    return {'rows': results, 'errors': errors}


@router.post('/accounts/{account_id}/confirm-statement')
def confirm_statement(account_id: int, data: Confirmation, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    owned_cash(db, user, account_id)
    row = data.row
    ids = set(data.transaction_ids)
    if len(ids) != len(data.transaction_ids) or row.amount <= 0 or row.day > today():
        raise HTTPException(422, 'Invalid statement or selection')
    transactions = db.query(Transaction).filter_by(user_id=user.id, account_id=account_id).filter(
        Transaction.id.in_(ids)).order_by(Transaction.id).with_for_update().all()
    already = db.query(StatementTransaction).filter(StatementTransaction.transaction_id.in_(ids)).first()
    if (already or len(transactions) != len(ids) or any(not eligible(tx, row, data.window_days) for tx in transactions)
            or sum(tx.amount for tx in transactions) != row.amount):
        raise HTTPException(409, 'Transactions cannot be matched to this row')
    match = StatementMatch(account_id=account_id, fingerprint=row.fingerprint(), day=row.day, amount=row.amount,
                           direction=row.direction, description=row.description.strip())
    try:
        db.add(match)
        db.flush()
        db.add_all([StatementTransaction(transaction_id=tx.id, match_id=match.id) for tx in transactions])
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, 'Statement row or transaction already matched') from exc
    return {'id': match.id}


class PlannedDay(BaseModel):
    day: date
    inflow: Money
    outflow: Money


class SnapshotInput(BaseModel):
    start: date
    days: list[PlannedDay] = Field(min_length=7, max_length=7)
    source: Literal['baseline', 'invoices', 'checks']


@router.post('/businesses/{business_id}/snapshots', status_code=201)
def save_snapshot(business_id: int, data: SnapshotInput, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    business(db, user, business_id)
    if data.start != today() + timedelta(days=1) or any(day.day != data.start + timedelta(days=i) for i, day in enumerate(data.days)):
        raise HTTPException(422, 'A snapshot must start tomorrow and cover seven consecutive days')
    accounts = [account for account in db.query(Account).filter_by(user_id=user.id, business_id=business_id, is_active=True)
                if account.account_type.value in ('checking', 'savings', 'other')]
    if not accounts or any(account.currency != 'IRT' for account in accounts):
        raise HTTPException(422, 'Comparable cash accounts are required')
    snapshot = ForecastSnapshot(business_id=business_id, start=data.start, account_ids=[account.id for account in accounts],
                                plan=data.model_dump(mode='json'))
    db.add(snapshot)
    db.commit()
    return {'id': snapshot.id}


@router.get('/businesses/{business_id}/snapshots')
def snapshots(business_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    business(db, user, business_id)
    rows = db.query(ForecastSnapshot).filter_by(business_id=business_id).order_by(ForecastSnapshot.id.desc()).limit(30)
    return [{'id': row.id, 'start': row.start, 'source': row.plan['source']} for row in rows]


@router.get('/businesses/{business_id}/snapshots/{snapshot_id}')
def compare_snapshot(business_id: int, snapshot_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    business(db, user, business_id)
    snapshot = db.query(ForecastSnapshot).filter_by(id=snapshot_id, business_id=business_id).first()
    if not snapshot:
        raise HTTPException(404, 'Snapshot not found')
    completed = min(7, max(0, (today() - snapshot.start).days))
    matches = db.query(StatementMatch).join(Account, Account.id == StatementMatch.account_id).filter(
        Account.id.in_(snapshot.account_ids), Account.user_id == user.id, Account.business_id == business_id,
        StatementMatch.day >= snapshot.start, StatementMatch.day < snapshot.start + timedelta(days=completed)
    ).order_by(StatementMatch.day, StatementMatch.id).all()
    results = []
    for planned in snapshot.plan['days'][:completed]:
        daily = [match for match in matches if match.day.isoformat() == planned['day']]
        inflow = sum((match.amount for match in daily if match.direction == 'income'), Decimal(0))
        outflow = sum((match.amount for match in daily if match.direction == 'expense'), Decimal(0))
        results.append({**planned, 'confirmed_inflow': str(inflow), 'confirmed_outflow': str(outflow),
                        'inflow_difference': str(inflow - Decimal(planned['inflow'])),
                        'outflow_difference': str(outflow - Decimal(planned['outflow'])),
                        'entries': [{'description': match.description, 'amount': str(match.amount),
                                     'direction': match.direction} for match in daily]})
    return {'completed_days': completed, 'rows': results, 'match_count': len(matches)}
