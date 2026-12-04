from sqlalchemy import JSON, Column, Date, ForeignKey, Integer, Numeric, String, UniqueConstraint

from app.db.base import Base


class StatementMatch(Base):
    __tablename__ = 'statement_matches'
    __table_args__ = (UniqueConstraint('account_id', 'fingerprint'),)

    id = Column(Integer, primary_key=True)
    account_id = Column(Integer, ForeignKey('accounts.id', ondelete='RESTRICT'), nullable=False, index=True)
    fingerprint = Column(String(64), nullable=False)
    day = Column(Date, nullable=False, index=True)
    amount = Column(Numeric(14, 2), nullable=False)
    direction = Column(String(7), nullable=False)
    description = Column(String(500), nullable=False)


class StatementTransaction(Base):
    __tablename__ = 'statement_transactions'

    transaction_id = Column(Integer, ForeignKey('transactions.id', ondelete='RESTRICT'), primary_key=True)
    match_id = Column(Integer, ForeignKey('statement_matches.id', ondelete='CASCADE'), nullable=False, index=True)


class ForecastSnapshot(Base):
    __tablename__ = 'forecast_snapshots'

    id = Column(Integer, primary_key=True)
    business_id = Column(Integer, ForeignKey('businesses.id', ondelete='CASCADE'), nullable=False, index=True)
    start = Column(Date, nullable=False)
    account_ids = Column(JSON, nullable=False)
    plan = Column(JSON, nullable=False)
