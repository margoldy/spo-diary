from sqlalchemy import select

from app.db.models import Library, User
from app.db.queries.library import LibraryQueries
from app.services.library import LibraryService


def refresh_catalog_scores(db, changed):
    if not changed:
        return
    db.flush()
    db.expire_all()
    library = LibraryService(db)
    for user_id in db.scalars(select(User.id).order_by(User.id)):
        LibraryQueries(db).lock_user(user_id)
        entries = db.scalars(select(Library).where(Library.user_id == user_id, Library.work_id.in_(changed)))
        for entry in entries:
            if entry.analysis in (None, "done") and not any(
                signal.source in ("review", "manual") for signal in entry.signals
            ):
                library.preferences.replace_signals(entry, library.rating_signals(entry))
        library.preferences.rescore(user_id)
