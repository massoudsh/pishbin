"""Add scoped invoice planning, statement links and immutable forecast snapshots."""
from alembic import op
import sqlalchemy as sa

revision = '20261204_cash_workflows'
down_revision = '20261030_settlement'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('invoices') as batch:
        batch.add_column(sa.Column('business_id', sa.Integer()))
        batch.add_column(sa.Column('promise_date', sa.Date()))
        batch.add_column(sa.Column('promise_note', sa.String(500)))
        batch.create_foreign_key('fk_invoices_business', 'businesses', ['business_id'], ['id'], ondelete='RESTRICT')
        batch.create_index('ix_invoices_business_id', ['business_id'])
    op.create_table('statement_matches',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('account_id', sa.Integer(), sa.ForeignKey('accounts.id', ondelete='RESTRICT'), nullable=False),
        sa.Column('fingerprint', sa.String(64), nullable=False),
        sa.Column('day', sa.Date(), nullable=False),
        sa.Column('amount', sa.Numeric(14, 2), nullable=False),
        sa.Column('direction', sa.String(7), nullable=False),
        sa.Column('description', sa.String(500), nullable=False),
        sa.UniqueConstraint('account_id', 'fingerprint'))
    op.create_index('ix_statement_matches_account_id', 'statement_matches', ['account_id'])
    op.create_index('ix_statement_matches_day', 'statement_matches', ['day'])
    op.create_table('statement_transactions',
        sa.Column('transaction_id', sa.Integer(), sa.ForeignKey('transactions.id', ondelete='RESTRICT'), primary_key=True),
        sa.Column('match_id', sa.Integer(), sa.ForeignKey('statement_matches.id', ondelete='CASCADE'), nullable=False))
    op.create_index('ix_statement_transactions_match_id', 'statement_transactions', ['match_id'])
    op.create_table('forecast_snapshots',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('business_id', sa.Integer(), sa.ForeignKey('businesses.id', ondelete='CASCADE'), nullable=False),
        sa.Column('start', sa.Date(), nullable=False),
        sa.Column('account_ids', sa.JSON(), nullable=False),
        sa.Column('plan', sa.JSON(), nullable=False))
    op.create_index('ix_forecast_snapshots_business_id', 'forecast_snapshots', ['business_id'])


def downgrade():
    for table in ('forecast_snapshots', 'statement_transactions', 'statement_matches'):
        op.drop_table(table)
    with op.batch_alter_table('invoices') as batch:
        batch.drop_index('ix_invoices_business_id')
        batch.drop_constraint('fk_invoices_business', type_='foreignkey')
        for name in ('business_id', 'promise_date', 'promise_note'):
            batch.drop_column(name)
