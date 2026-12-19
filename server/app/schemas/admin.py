from typing import Literal
from uuid import UUID

from pydantic import Field, field_validator, model_validator

from app.schemas.common import Reference, Schema, unique
from app.schemas.works import Adaptation, WorkCard, WorkInput

CatalogAgeRating = Literal["0+", "6+", "12+", "16+", "18+", "G", "PG", "PG-13", "R", "R+", "R18+"]
ReferenceKind = Literal["genres", "tags"]


class CatalogTag(Schema):
    tag_id: UUID
    is_main: bool


class CatalogWrite(WorkInput):
    age_rating: CatalogAgeRating | None = None
    tags: list[CatalogTag] = Field(default_factory=list, max_length=100)
    _unique_tags = field_validator("tags")(unique)

    @model_validator(mode="after")
    def main_tag(self):
        if self.tags and not any(tag.is_main for tag in self.tags):
            raise ValueError("Отметьте хотя бы один основной признак")
        return self


class CatalogTagResponse(Reference):
    is_main: bool


class AdminWorkCard(WorkCard):
    description: str | None
    tags: list[CatalogTagResponse]


class AdminWorkResponse(Schema):
    work: AdminWorkCard
    adaptations: list[Adaptation]


class LinkAdaptation(Schema):
    work_id: UUID


class ReferenceWrite(Schema):
    name: str = Field(min_length=1, max_length=100)
