import csv
import io
import random
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import Entry, Winner
from ..schemas import EntryCreate, EntryResponse, WinnerResponse
from ..services.email_service import send_winner_email
from ..services.ticket_service import assign_ticket_number
from ..utils import get_competition_or_404

router = APIRouter(prefix="/competitions/{competition_id}", tags=["entries"])


@router.post("/entries", response_model=EntryResponse, status_code=201)
def create_entry(
    competition_id: uuid.UUID,
    data: EntryCreate,
    db: Session = Depends(get_db),
):
    competition = get_competition_or_404(competition_id, db)

    if competition.status != "published":
        raise HTTPException(
            status_code=400, detail="Competition is not open for entries"
        )
    if competition.tickets_sold >= competition.total_tickets:
        raise HTTPException(status_code=400, detail="Competition is sold out")

    ticket_number = assign_ticket_number(db, competition_id)

    entry = Entry(
        competition_id=competition_id,
        user_name=data.user_name,
        user_email=data.user_email,
        ticket_number=ticket_number,
    )
    db.add(entry)
    competition.tickets_sold += 1
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/entries")
def list_entries(
    competition_id: uuid.UUID,
    winning_ticket: Optional[int] = Query(None),
    export: Optional[str] = Query(None, description="Pass 'csv' to download"),
    db: Session = Depends(get_db),
):
    get_competition_or_404(competition_id, db)

    query = db.query(Entry).filter(Entry.competition_id == competition_id)

    if winning_ticket is not None:
        query = query.filter(Entry.ticket_number == winning_ticket)

    entries = query.order_by(Entry.ticket_number).all()

    if export == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["ticket_number", "user_name", "user_email", "purchased_at"])
        for e in entries:
            writer.writerow(
                [e.ticket_number, e.user_name, e.user_email, e.purchased_at.isoformat()]
            )
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=entries_{competition_id}.csv"
            },
        )

    return [EntryResponse.model_validate(e) for e in entries]


@router.post("/announce-winner", response_model=WinnerResponse, status_code=201)
def announce_winner(
    competition_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    competition = get_competition_or_404(competition_id, db)

    existing = db.query(Winner).filter(Winner.competition_id == competition_id).first()
    if existing:
        raise HTTPException(
            status_code=409, detail="A winner has already been announced for this competition"
        )

    entries = db.query(Entry).filter(Entry.competition_id == competition_id).all()
    if not entries:
        raise HTTPException(status_code=400, detail="No entries found for this competition")

    winning_entry = random.choice(entries)

    winner = Winner(
        competition_id=competition_id,
        entry_id=winning_entry.id,
        winning_ticket_number=winning_entry.ticket_number,
    )
    db.add(winner)
    db.commit()

    winner = (
        db.query(Winner)
        .options(joinedload(Winner.entry))
        .filter(Winner.id == winner.id)
        .first()
    )

    send_winner_email(
        winner_email=winning_entry.user_email,
        winner_name=winning_entry.user_name,
        competition_title=competition.title,
        ticket_number=winning_entry.ticket_number,
    )

    return winner
