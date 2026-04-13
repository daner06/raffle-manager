import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Competition
from ..schemas import CompetitionCreate, CompetitionResponse, CompetitionUpdate
from ..utils import get_competition_or_404

router = APIRouter(prefix="/competitions", tags=["competitions"])


@router.post("/", response_model=CompetitionResponse, status_code=201)
def create_competition(data: CompetitionCreate, db: Session = Depends(get_db)):
    competition = Competition(**data.model_dump())
    db.add(competition)
    db.commit()
    db.refresh(competition)
    return competition


@router.get("/", response_model=List[CompetitionResponse])
def list_competitions(
    status: Optional[str] = Query(None, description="Filter by status: draft | published"),
    db: Session = Depends(get_db),
):
    if status and status not in ("draft", "published"):
        raise HTTPException(status_code=400, detail="status must be 'draft' or 'published'")

    query = db.query(Competition).filter(Competition.deleted_at.is_(None))
    if status:
        query = query.filter(Competition.status == status)
    return query.order_by(Competition.created_at.desc()).all()


@router.get("/{competition_id}", response_model=CompetitionResponse)
def get_competition(competition_id: uuid.UUID, db: Session = Depends(get_db)):
    return get_competition_or_404(competition_id, db)


@router.put("/{competition_id}", response_model=CompetitionResponse)
def update_competition(
    competition_id: uuid.UUID,
    data: CompetitionUpdate,
    db: Session = Depends(get_db),
):
    competition = get_competition_or_404(competition_id, db)

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(competition, field, value)

    db.commit()
    db.refresh(competition)
    return competition


@router.delete("/{competition_id}", status_code=204)
def delete_competition(competition_id: uuid.UUID, db: Session = Depends(get_db)):
    competition = get_competition_or_404(competition_id, db)
    competition.deleted_at = datetime.now(timezone.utc)
    db.commit()
