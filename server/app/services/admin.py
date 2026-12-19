from sqlalchemy import delete, func, select

from app.core.errors import ApiError
from app.core.reference import TYPE_CODES, TYPE_IDS
from app.db.models import Genre, Tag, Work, WorkGenre, WorkGroup, WorkTag
from app.db.queries.library import LibraryQueries
from app.db.queries.works import WorksQueries
from app.services.catalog_scores import refresh_catalog_scores
from app.services.presenters import cover_url, reference, work_card

REFERENCES = {"genres": Genre, "tags": Tag}


class AdminService:
    def __init__(self, db):
        self.db = db
        self.works = WorksQueries(db)

    def detail(self, work_id):
        work = self.works.get_work(work_id)
        tags = self.db.execute(
            select(Tag, WorkTag.is_main)
            .join(WorkTag, WorkTag.tag_id == Tag.id)
            .where(WorkTag.work_id == work_id)
            .order_by(func.lower(Tag.name), Tag.id)
        )
        return {
            "work": {
                **work_card(work),
                "description": work.description,
                "tags": [{**reference(tag), "is_main": is_main} for tag, is_main in tags],
            },
            "adaptations": [
                {"id": row.id, "title": row.title, "type": TYPE_CODES[row.type_id], "cover_url": cover_url(row)}
                for row in self.works.adaptations(work)
            ],
        }

    def save_work(self, body, work_id=None):
        LibraryQueries(self.db).lock_catalog()
        self.works.references(Genre, body.genre_ids)
        self.works.references(Tag, [tag.tag_id for tag in body.tags])
        values = body.model_dump(exclude={"genre_ids", "tags", "type"})
        type_id = TYPE_IDS[body.type]
        work = self.works.get_work(work_id) if work_id is not None else Work(type_id=type_id)
        old_type = work.type_id
        old_genres = {genre.id for genre in work.genres}
        old_tags = (
            dict(self.db.execute(select(WorkTag.tag_id, WorkTag.is_main).where(WorkTag.work_id == work_id)).all())
            if work_id is not None
            else {}
        )
        genres = set(body.genre_ids)
        tags = {tag.tag_id: tag.is_main for tag in body.tags}
        for field, value in values.items():
            setattr(work, field, value)
        work.type_id = type_id
        work.catalog_edited = True
        self.db.add(work)
        self.db.flush()
        if genres != old_genres:
            self.db.execute(delete(WorkGenre).where(WorkGenre.work_id == work.id))
            self.db.add_all([WorkGenre(work_id=work.id, genre_id=id) for id in genres])
        if tags != old_tags:
            self.db.execute(delete(WorkTag).where(WorkTag.work_id == work.id))
            self.db.add_all([WorkTag(work_id=work.id, tag_id=id, is_main=main) for id, main in tags.items()])
        id = work.id
        if work_id is None or old_type != type_id or genres != old_genres or tags != old_tags:
            refresh_catalog_scores(self.db, {id})
        self.db.commit()
        return self.detail(id)

    def link(self, work_id, target_id):
        if work_id == target_id:
            raise ApiError(422, "SAME_ADAPTATION", "Выберите другое произведение")
        LibraryQueries(self.db).lock_catalog()
        work = self.works.get_work(work_id)
        target = self.works.get_work(target_id)
        if work.group_id is not None and work.group_id == target.group_id:
            return self.detail(work_id)
        group_id = work.group_id or target.group_id
        if group_id is None:
            group = WorkGroup()
            self.db.add(group)
            self.db.flush()
            group_id = group.id
        old_group = target.group_id if target.group_id != group_id else None
        members = [work, target, *self.works.adaptations(work), *self.works.adaptations(target)]
        for member in members:
            member.group_id = group_id
            member.catalog_edited = True
        self.db.flush()
        if old_group is not None:
            self.db.delete(self.db.get(WorkGroup, old_group))
        self.db.commit()
        return self.detail(work_id)

    def unlink(self, work_id):
        LibraryQueries(self.db).lock_catalog()
        work = self.works.get_work(work_id)
        if work.group_id is None:
            return self.detail(work_id)
        group = self.db.get(WorkGroup, work.group_id)
        members = self.works.adaptations(work)
        work.group_id = None
        work.catalog_edited = True
        if len(members) <= 1:
            for member in members:
                member.group_id = None
                member.catalog_edited = True
            self.db.flush()
            self.db.delete(group)
        self.db.commit()
        return self.detail(work_id)

    def save_reference(self, kind, name, reference_id=None):
        LibraryQueries(self.db).lock_catalog()
        model = REFERENCES[kind]
        row = self.db.get(model, reference_id) if reference_id is not None else model()
        if row is None:
            raise ApiError(404, "REFERENCE_NOT_FOUND", "Жанр или признак не найден")
        query = select(model.id).where(func.lower(model.name) == func.lower(name))
        if reference_id is not None:
            query = query.where(model.id != reference_id)
        if self.db.scalar(query) is not None:
            raise ApiError(409, "REFERENCE_EXISTS", "Такое название уже есть")
        row.name = name
        self.db.add(row)
        self.db.commit()
        return reference(row)
