import uuid

from sqlalchemy import (
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from .database import Base


class Competition(Base):
    __tablename__ = "competitions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    short_description = Column(Text, nullable=False)
    full_description = Column(Text, nullable=False)
    cover_image_url = Column(String(500), nullable=True)
    gallery_image_urls = Column(JSON, default=list, nullable=False)
    ticket_price = Column(Numeric(10, 2), nullable=False)
    total_tickets = Column(Integer, nullable=False)
    tickets_sold = Column(Integer, default=0, nullable=False)
    start_date = Column(DateTime(timezone=True), nullable=False)
    end_date = Column(DateTime(timezone=True), nullable=False)
    status = Column(
        Enum("draft", "published", name="competition_status"),
        default="draft",
        nullable=False,
    )
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    entries = relationship("Entry", back_populates="competition")
    winners = relationship("Winner", back_populates="competition")


class Entry(Base):
    __tablename__ = "entries"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    competition_id = Column(
        UUID(as_uuid=True), ForeignKey("competitions.id"), nullable=False
    )
    user_name = Column(String(255), nullable=False)
    user_email = Column(String(255), nullable=False)
    ticket_number = Column(Integer, nullable=False)
    purchased_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    competition = relationship("Competition", back_populates="entries")
    winner = relationship("Winner", back_populates="entry", uselist=False)


class Winner(Base):
    __tablename__ = "winners"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    competition_id = Column(
        UUID(as_uuid=True), ForeignKey("competitions.id"), nullable=False
    )
    entry_id = Column(UUID(as_uuid=True), ForeignKey("entries.id"), nullable=False, unique=True)
    winning_ticket_number = Column(Integer, nullable=False)
    announced_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    competition = relationship("Competition", back_populates="winners")
    entry = relationship("Entry", back_populates="winner")
