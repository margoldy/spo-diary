from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.collections import CollectionDetail, CollectionName, CollectionSummary, SharedCollection
from app.schemas.common import Page, PageQuery
from app.services.collections import CollectionsService

router = APIRouter(tags=["Подборки"])
CurrentUser = Annotated[User, Depends(get_current_user)]
Database = Annotated[Session, Depends(get_db)]
Pagination = Annotated[PageQuery, Query()]


@router.get("/me/collections", response_model=Page[CollectionSummary])
def listing(filters: Pagination, user: CurrentUser, db: Database):
    return CollectionsService(db).list(user.id, filters)


@router.post("/me/collections", response_model=CollectionSummary, status_code=201)
def create(body: CollectionName, user: CurrentUser, db: Database):
    return CollectionsService(db).create(user.id, body.name)


@router.get("/me/collections/{id}", response_model=CollectionDetail)
def detail(id: UUID, filters: Pagination, user: CurrentUser, db: Database):
    return CollectionsService(db).detail(user.id, id, filters)


@router.patch("/me/collections/{id}", response_model=CollectionSummary)
def rename(id: UUID, body: CollectionName, user: CurrentUser, db: Database):
    return CollectionsService(db).rename(user.id, id, body.name)


@router.delete("/me/collections/{id}", status_code=204)
def delete(id: UUID, user: CurrentUser, db: Database):
    CollectionsService(db).delete(user.id, id)
    return Response(status_code=204)


@router.put("/me/collections/{id}/entries/{entry_id}", status_code=204)
def add_entry(id: UUID, entry_id: UUID, user: CurrentUser, db: Database):
    CollectionsService(db).add(user.id, id, entry_id)
    return Response(status_code=204)


@router.delete("/me/collections/{id}/entries/{entry_id}", status_code=204)
def remove_entry(id: UUID, entry_id: UUID, user: CurrentUser, db: Database):
    CollectionsService(db).remove(user.id, id, entry_id)
    return Response(status_code=204)


@router.put("/me/collections/{id}/share", response_model=CollectionSummary)
def share(id: UUID, user: CurrentUser, db: Database):
    return CollectionsService(db).sharing(user.id, id, True)


@router.delete("/me/collections/{id}/share", status_code=204)
def revoke(id: UUID, user: CurrentUser, db: Database):
    CollectionsService(db).sharing(user.id, id, False)
    return Response(status_code=204)


@router.get("/shared/collections/{token}", response_model=SharedCollection)
def shared(
    token: Annotated[str, Path(min_length=43, max_length=43)], filters: Pagination, user: CurrentUser, db: Database
):
    return CollectionsService(db).shared(user.id, token, filters)
