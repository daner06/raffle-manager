from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, field_validator


class CompetitionCreate(BaseModel):
    title: str
    short_description: str
    full_description: str
    cover_image_url: Optional[str] = None
    gallery_image_urls: List[str] = []
    ticket_price: Decimal
    total_tickets: int
    start_date: datetime
    end_date: datetime
    status: str = "draft"

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in ("draft", "published"):
            raise ValueError("status must be 'draft' or 'published'")
        return v

    @field_validator("total_tickets")
    @classmethod
    def validate_total_tickets(cls, v: int) -> int:
        if v < 1:
            raise ValueError("total_tickets must be at least 1")
        return v

    @field_validator("ticket_price")
    @classmethod
    def validate_ticket_price(cls, v: Decimal) -> Decimal:
        if v < 0:
            raise ValueError("ticket_price cannot be negative")
        return v


class CompetitionUpdate(BaseModel):
    title: Optional[str] = None
    short_description: Optional[str] = None
    full_description: Optional[str] = None
    cover_image_url: Optional[str] = None
    gallery_image_urls: Optional[List[str]] = None
    ticket_price: Optional[Decimal] = None
    total_tickets: Optional[int] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[str] = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ("draft", "published"):
            raise ValueError("status must be 'draft' or 'published'")
        return v


class CompetitionResponse(BaseModel):
    id: UUID
    title: str
    short_description: str
    full_description: str
    cover_image_url: Optional[str]
    gallery_image_urls: List[str]
    ticket_price: Decimal
    total_tickets: int
    tickets_sold: int
    start_date: datetime
    end_date: datetime
    status: str
    deleted_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EntryCreate(BaseModel):
    user_name: str
    user_email: EmailStr


class EntryResponse(BaseModel):
    id: UUID
    competition_id: UUID
    user_name: str
    user_email: str
    ticket_number: int
    purchased_at: datetime

    model_config = {"from_attributes": True}


class WinnerResponse(BaseModel):
    id: UUID
    competition_id: UUID
    entry_id: UUID
    winning_ticket_number: int
    announced_at: datetime
    entry: EntryResponse

    model_config = {"from_attributes": True}


class ImageUploadResponse(BaseModel):
    url: str
    filename: str
