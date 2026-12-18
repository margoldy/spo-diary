from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field, StrictInt, field_validator, model_validator

from app.schemas.common import Choices, Rating, Reference, ReviewText, Schema, Status, WorkType, unique


class ReadingProgress(Schema):
    unit: Literal["chapter", "episode"]
    current: StrictInt = Field(ge=0, le=2_147_483_647)
    total: StrictInt | None = Field(default=None, ge=1, le=2_147_483_647)

    @model_validator(mode="after")
    def valid_total(self):
        if self.total is not None and self.current > self.total:
            raise ValueError("Текущая глава или серия превышает общее количество")
        return self


class FeedbackCreate(Schema):
    status: Status = "planned"
    rating: Rating | None = None
    liked: ReviewText = None
    disliked: ReviewText = None
    comment: ReviewText = None
    progress: ReadingProgress | None = None
    manual_tags: Choices = Field(default_factory=list)
    _unique = field_validator("manual_tags")(unique)


class LibraryCreate(FeedbackCreate):
    work_id: UUID


class LibraryUpdate(FeedbackCreate):
    @model_validator(mode="after")
    def nonempty(self):
        if not self.model_fields_set:
            raise ValueError("Передайте хотя бы одно поле")
        return self


class Analysis(Schema):
    status: Literal["none", "pending", "running", "done", "error"]
    version: int


class Signal(Schema):
    tag: Reference
    value: float
    quote: str | None


class AnalysisResponse(Schema):
    analysis: Analysis
    effective_source: Literal["none", "manual", "review", "rating"]
    signals: list[Signal]


class EntryResponse(AnalysisResponse):
    id: UUID
    status: Status
    rating: int | None
    liked: str | None
    disliked: str | None
    comment: str | None
    created_at: datetime
    progress: ReadingProgress | None = None


class LibraryBrief(Schema):
    id: UUID
    status: Status
    rating: int | None


class LibraryPeriod(Schema):
    start: date | None = None
    end: date | None = None

    @model_validator(mode="after")
    def valid_period(self):
        if self.start and self.end and self.end < self.start:
            raise ValueError("Дата окончания должна быть не раньше даты начала")
        return self


class LibraryStatistics(Schema):
    total: int
    by_type: dict[WorkType, int]
    by_status: dict[Status, int]
    by_rating: dict[int, int]


class RandomLibraryQuery(Schema):
    types: list[WorkType] = Field(default_factory=list, max_length=14)
    genre_ids: list[UUID] = Field(default_factory=list, max_length=26)
