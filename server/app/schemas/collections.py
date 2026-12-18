from uuid import UUID

from pydantic import Field

from app.schemas.common import Page, Schema
from app.schemas.works import CatalogCard, LibraryResponse


class CollectionName(Schema):
    name: str = Field(min_length=1, max_length=100)


class CollectionSummary(CollectionName):
    id: UUID
    share_token: str | None
    count: int


class CollectionDetail(Page[LibraryResponse]):
    collection: CollectionSummary


class SharedCollection(Page[CatalogCard]):
    name: str
