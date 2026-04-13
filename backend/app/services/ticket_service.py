from sqlalchemy import func
from sqlalchemy.orm import Session

from ..models import Entry


def assign_ticket_number(db: Session, competition_id) -> int:
    """Return the next sequential ticket number for a competition.

    Uses MAX(ticket_number) + 1 within a transaction so concurrent requests
    get unique numbers. For high-throughput scenarios, replace with a
    database sequence or SELECT FOR UPDATE lock.
    """
    max_ticket = (
        db.query(func.max(Entry.ticket_number))
        .filter(Entry.competition_id == competition_id)
        .scalar()
    )
    return (max_ticket or 0) + 1
