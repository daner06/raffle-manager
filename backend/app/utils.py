import uuid

from fastapi import HTTPException
from sqlalchemy.orm import Session

from .models import Competition


def get_competition_or_404(competition_id: uuid.UUID, db: Session) -> Competition:
    competition = (
        db.query(Competition)
        .filter(Competition.id == competition_id, Competition.deleted_at.is_(None))
        .first()
    )
    if not competition:
        raise HTTPException(status_code=404, detail="Competition not found")
    return competition
