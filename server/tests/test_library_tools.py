from datetime import datetime, timezone
from uuid import UUID, uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import create_token
from app.db.models import Library
from app.db.session import get_engine
from app.main import app
from tests.test_api import ORIGIN, ApiFixture


class LibraryToolsTests(ApiFixture):
    def test_progress_preserves_review_and_status(self):
        entry = self.add(status="in_progress", rating=4, comment="Личный отзыв")
        self.assertIsNone(entry["progress"])
        progress = {"unit": "chapter", "current": 3, "total": 3}
        saved = self.update(entry, progress=progress)
        self.assertEqual(saved["progress"], progress)
        self.assertEqual(saved["status"], "in_progress")
        self.assertEqual(saved["rating"], 4)
        self.assertEqual(saved["comment"], entry["comment"])
        self.assertEqual(saved["analysis"], entry["analysis"])
        self.assertEqual(self.request("GET", f"/works/{self.works[0]}")["entry"]["progress"], progress)
        self.assertEqual(self.request("GET", "/me/library")["items"][0]["progress"], progress)
        path = f"/me/library/{entry['id']}"
        for invalid in (
            {"unit": "page", "current": 1},
            {"unit": "chapter", "current": 4, "total": 3},
            {"unit": "chapter", "current": -1},
            {"unit": "chapter", "current": 3, "total": 0},
            {"unit": "chapter", "current": True},
        ):
            with self.subTest(progress=invalid):
                self.request("PATCH", path, expected=422, json={"progress": invalid})
        with TestClient(app, headers={"Origin": ORIGIN}) as other:
            other.cookies.set("access_token", create_token(self.other_id))
            self.assertEqual(other.patch("/api/v1" + path, json={"progress": None}).status_code, 404)
        self.assertEqual(self.request("GET", path)["progress"], progress)
        self.assertEqual(
            self.update(entry, progress={"unit": "chapter", "current": 4, "total": None})["progress"]["current"], 4
        )
        self.assertIsNone(self.update(entry, progress=None)["progress"])

    def test_statistics_period_and_random_filters(self):
        self.assertIsNone(self.request("GET", "/me/library/random"))
        first = self.add(0, rating=5)
        second = self.add(1, status="completed", rating=2)
        private = self.request(
            "POST",
            "/me/private-works",
            expected=201,
            json={"title": "Личная манга", "type": "manga", "genre_ids": [str(self.genre)]},
        )
        with Session(get_engine()) as db:
            db.get(Library, UUID(first["id"])).created_at = datetime(2026, 9, 1, 23, 59, tzinfo=timezone.utc)
            db.get(Library, UUID(second["id"])).created_at = datetime(2026, 9, 2, tzinfo=timezone.utc)
            db.get(Library, UUID(private["id"])).created_at = datetime(2026, 9, 1, tzinfo=timezone.utc)
            db.add(Library(user_id=self.other_id, work_id=self.works[2], rating=1))
            db.commit()
        stats = self.request("GET", "/me/library/statistics", params={"start": "2026-09-01", "end": "2026-09-01"})
        self.assertEqual(stats["total"], 2)
        self.assertEqual(stats["by_type"], {"book": 1, "manga": 1})
        self.assertEqual(stats["by_status"]["planned"], 2)
        self.assertEqual(stats["by_rating"], {"1": 0, "2": 0, "3": 0, "4": 0, "5": 1})
        self.assertEqual(self.request("GET", "/me/library/statistics")["by_status"]["completed"], 1)
        self.request("GET", "/me/library/statistics", expected=422, params={"start": "2026-09-02", "end": "2026-09-01"})
        self.request("GET", "/me/library/statistics", expected=422, params={"start": "2026-09-30T12:00:00"})
        random = self.request("GET", "/me/library/random", params={"types": "manga", "genre_ids": str(self.genre)})
        self.assertEqual(random["id"], private["id"])
        self.assertIsNone(self.request("GET", "/me/library/random", params={"types": "anime"}))
        self.request("GET", "/me/library/random", expected=422, params={"genre_ids": str(uuid4())})

    def test_collection_lifecycle_sharing_and_privacy(self):
        entry = self.add(comment="Отзыв владельца")
        private = self.request(
            "POST", "/me/private-works", expected=201, json={"title": "Секретное название", "type": "book"}
        )
        collection = self.request("POST", "/me/collections", expected=201, json={"name": "  На лето  "})
        self.assertEqual(collection["name"], "На лето")
        path = f"/me/collections/{collection['id']}"
        self.request("POST", "/me/collections", expected=422, json={"name": "   "})
        for item in (entry, private, entry):
            self.request("PUT", f"{path}/entries/{item['id']}", expected=204)
        second = self.request("POST", "/me/collections", expected=201, json={"name": "Другое"})
        self.request("PUT", f"/me/collections/{second['id']}/entries/{entry['id']}", expected=204)
        self.assertEqual(self.request("GET", path, params={"limit": 1})["total"], 2)
        self.assertEqual(self.request("GET", "/me/collections")["total"], 2)
        self.assertEqual(
            self.request("PUT", f"{path}/entries/{uuid4()}", expected=404)["error"]["code"], "LIBRARY_ENTRY_NOT_FOUND"
        )
        token = self.request("PUT", f"{path}/share")["share_token"]
        self.assertEqual(self.request("PUT", f"{path}/share")["share_token"], token)
        self.request("PATCH", path, json={"name": "Летний список"})
        link = f"/api/v1/shared/collections/{token}"
        with TestClient(app, headers={"Origin": ORIGIN}) as other:
            self.assertEqual(other.get(link).status_code, 401)
            other.cookies.set("access_token", create_token(self.other_id))
            for method in ("GET", "DELETE"):
                self.assertEqual(other.request(method, "/api/v1" + path).status_code, 404)
            other_entry = other.post(
                "/api/v1/me/library", json={"work_id": str(self.works[0]), "status": "dropped"}
            ).json()
            self.request("PUT", f"{path}/entries/{other_entry['id']}", expected=404)
            response = other.get(link)
            self.assertEqual(response.status_code, 200, response.text)
            shared = response.json()
            self.assertEqual(shared["name"], "Летний список")
            self.assertEqual(shared["total"], 1)
            self.assertEqual(shared["items"][0]["library"]["id"], other_entry["id"])
            self.assertNotIn("Отзыв владельца", response.text)
            self.assertNotIn("Секретное название", response.text)
            self.request("DELETE", f"{path}/share", expected=204)
            self.assertEqual(other.get(link).status_code, 404)
        self.assertNotEqual(self.request("PUT", f"{path}/share")["share_token"], token)
        self.request("DELETE", f"/me/library/{private['id']}", expected=204)
        self.assertEqual(self.request("GET", path)["total"], 1)
        self.request("DELETE", path, expected=204)
        self.assertEqual(self.request("GET", f"/me/library/{entry['id']}")["id"], entry["id"])
        self.assertEqual(self.request("GET", f"/me/collections/{second['id']}")["total"], 1)
