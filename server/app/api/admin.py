from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Response, UploadFile
from sqlalchemy.orm import Session

from app.core.deps import get_admin
from app.db.session import get_db
from app.schemas.admin import AdminWorkResponse, CatalogWrite, LinkAdaptation, ReferenceKind, ReferenceWrite
from app.schemas.common import Reference
from app.schemas.works import CoverResponse
from app.services.admin import AdminService
from app.services.covers import MAX_BYTES, CoversService

router = APIRouter(prefix="/admin", tags=["Администрирование"], dependencies=[Depends(get_admin)])


@router.get("/works/{id}", response_model=AdminWorkResponse)
def get_work(id: UUID, db: Session = Depends(get_db)):
    return AdminService(db).detail(id)


@router.post("/works", response_model=AdminWorkResponse, status_code=201)
def create_work(body: CatalogWrite, db: Session = Depends(get_db)):
    return AdminService(db).save_work(body)


@router.put("/works/{id}", response_model=AdminWorkResponse)
def update_work(id: UUID, body: CatalogWrite, db: Session = Depends(get_db)):
    return AdminService(db).save_work(body, id)


@router.put("/works/{id}/cover", response_model=CoverResponse)
def replace_cover(id: UUID, file: Annotated[UploadFile, File()], db: Session = Depends(get_db)):
    return CoversService(db).replace_catalog(id, file.file.read(MAX_BYTES + 1))


@router.delete("/works/{id}/cover", status_code=204)
def remove_cover(id: UUID, db: Session = Depends(get_db)):
    CoversService(db).replace_catalog(id)
    return Response(status_code=204)


@router.post("/works/{id}/adaptations", response_model=AdminWorkResponse)
def link_adaptation(id: UUID, body: LinkAdaptation, db: Session = Depends(get_db)):
    return AdminService(db).link(id, body.work_id)


@router.delete("/works/{id}/adaptations", response_model=AdminWorkResponse)
def unlink_adaptation(id: UUID, db: Session = Depends(get_db)):
    return AdminService(db).unlink(id)


@router.post("/{kind}", response_model=Reference, status_code=201)
def create_reference(kind: ReferenceKind, body: ReferenceWrite, db: Session = Depends(get_db)):
    return AdminService(db).save_reference(kind, body.name)


@router.put("/{kind}/{id}", response_model=Reference)
def rename_reference(kind: ReferenceKind, id: UUID, body: ReferenceWrite, db: Session = Depends(get_db)):
    return AdminService(db).save_reference(kind, body.name, id)
