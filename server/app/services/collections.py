from secrets import token_urlsafe

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, selectinload

from app.core.errors import ApiError
from app.db.models import Collection, CollectionItem, Library, Work
from app.db.queries.library import LibraryQueries
from app.db.queries.works import WorksQueries
from app.services.presenters import catalog_card, entry_response


class CollectionsService:
    def __init__(self, db: Session):
        self.db = db
        self.library = LibraryQueries(db)
        self.works = WorksQueries(db)

    @staticmethod
    def summary(collection, count):
        return {"id": collection.id, "name": collection.name, "share_token": collection.share_token, "count": count}

    def own(self, user_id, collection_id):
        collection = self.db.scalar(
            select(Collection).where(Collection.id == collection_id, Collection.user_id == user_id)
        )
        if collection is None:
            raise ApiError(404, "COLLECTION_NOT_FOUND", "Подборка не найдена")
        return collection

    def count(self, collection_id):
        return self.db.scalar(select(func.count()).where(CollectionItem.collection_id == collection_id))

    def list(self, user_id, filters):
        total = self.db.scalar(select(func.count()).where(Collection.user_id == user_id))
        rows = self.db.execute(
            select(Collection, func.count(CollectionItem.library_id))
            .outerjoin(CollectionItem, CollectionItem.collection_id == Collection.id)
            .where(Collection.user_id == user_id)
            .group_by(Collection.id)
            .order_by(func.lower(Collection.name), Collection.id)
            .offset(filters.offset)
            .limit(filters.limit)
        )
        return {"items": [self.summary(collection, count) for collection, count in rows], "total": total}

    def detail(self, user_id, collection_id, filters):
        collection = self.own(user_id, collection_id)
        query = self.members(collection.id).options(selectinload(Library.progress))
        rows, total = self.works.page(query.order_by(Library.created_at.desc(), Library.id), filters)
        return {
            "collection": self.summary(collection, total),
            "items": [entry_response(entry, include_work=True) for entry in rows],
            "total": total,
        }

    @staticmethod
    def members(collection_id):
        return (
            select(Library)
            .join(CollectionItem, CollectionItem.library_id == Library.id)
            .where(CollectionItem.collection_id == collection_id)
        )

    def create(self, user_id, name):
        self.library.lock_user(user_id)
        collection = Collection(user_id=user_id, name=name)
        self.db.add(collection)
        self.db.commit()
        return self.summary(collection, 0)

    def rename(self, user_id, collection_id, name):
        self.library.lock_user(user_id)
        collection = self.own(user_id, collection_id)
        collection.name = name
        count = self.count(collection.id)
        self.db.commit()
        return self.summary(collection, count)

    def delete(self, user_id, collection_id):
        self.library.lock_user(user_id)
        self.db.delete(self.own(user_id, collection_id))
        self.db.commit()

    def add(self, user_id, collection_id, entry_id):
        self.library.lock_user(user_id)
        self.own(user_id, collection_id)
        self.library.get_entry(entry_id, user_id)
        self.db.execute(
            insert(CollectionItem)
            .values(user_id=user_id, collection_id=collection_id, library_id=entry_id)
            .on_conflict_do_nothing(index_elements=["collection_id", "library_id"])
        )
        self.db.commit()

    def remove(self, user_id, collection_id, entry_id):
        self.library.lock_user(user_id)
        self.own(user_id, collection_id)
        item = self.db.get(CollectionItem, (collection_id, entry_id))
        if item is not None:
            self.db.delete(item)
        self.db.commit()

    def sharing(self, user_id, collection_id, enabled):
        self.library.lock_user(user_id)
        collection = self.own(user_id, collection_id)
        if enabled and collection.share_token is None:
            collection.share_token = token_urlsafe(32)
        elif not enabled:
            collection.share_token = None
        count = self.count(collection.id)
        self.db.commit()
        return self.summary(collection, count)

    def shared(self, viewer_id, token, filters):
        collection = self.db.scalar(select(Collection).where(Collection.share_token == token))
        if collection is None:
            raise ApiError(404, "COLLECTION_NOT_FOUND", "Подборка не найдена или доступ закрыт")
        query = (
            select(Work)
            .join(Library, Library.work_id == Work.id)
            .join(CollectionItem, CollectionItem.library_id == Library.id)
            .where(CollectionItem.collection_id == collection.id)
            .order_by(func.lower(Work.title), Work.id)
        )
        works, total = self.works.page(query, filters)
        entries = self.works.entries(viewer_id, [work.id for work in works])
        return {
            "name": collection.name,
            "items": [catalog_card(work, entries.get(work.id)) for work in works],
            "total": total,
        }
