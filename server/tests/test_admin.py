import io
import json
import tempfile
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

from PIL import Image

from app.core.config import get_settings
from app.db.seed import load
from tests.test_api import ApiFixture


class AdminTests(ApiFixture):
    def setUp(self):
        super().setUp()
        allowlist = patch.object(get_settings(), "admin_emails", " FIRST@example.com, editor@example.com ")
        allowlist.start()
        self.addCleanup(allowlist.stop)

    def test_role_comes_from_the_launch_config(self):
        target = f"/admin/works/{self.works[0]}"
        self.assertEqual(self.request("GET", "/me")["role"], "admin")
        self.request("GET", target)
        with patch.object(get_settings(), "admin_emails", "editor@example.com"):
            self.assertEqual(self.request("GET", "/me")["role"], "user")
            for method, path, body in (
                ("GET", target, None),
                ("POST", "/admin/works", {"title": "Проверка", "type": "book"}),
                ("PUT", target, {"title": "Проверка", "type": "book"}),
                ("DELETE", f"{target}/cover", None),
                ("POST", f"{target}/adaptations", {"work_id": str(self.works[1])}),
                ("POST", "/admin/tags", {"name": "Проверка"}),
            ):
                result = self.request(method, path, expected=403, json=body)
                self.assertEqual(result["error"]["code"], "ADMIN_REQUIRED")
        self.client.cookies.clear()
        self.request("GET", target, expected=401)

        with patch("app.services.auth.send_code") as sender:
            code = self.request("POST", "/auth/request-code", json={"email": "EDITOR@example.com"})
        result = self.request(
            "POST", "/auth/verify-code", json={"code_id": code["code_id"], "code": sender.call_args.args[1]}
        )
        self.assertTrue(result["is_new_user"])
        self.assertEqual(result["user"]["role"], "admin")
        self.request("GET", target)

    def test_catalog_metadata_and_cover(self):
        body = {"title": "Новая книга", "type": "book", "age_rating": "PG-13", "genre_ids": [str(self.genre)]}
        created = self.request("POST", "/admin/works", expected=201, json=body)["work"]
        path = f"/admin/works/{created['id']}"
        self.assertEqual(self.request("GET", "/works?q=Новая%20книга")["total"], 1)
        invalid = {**body, "tags": [{"tag_id": str(self.tags[0]), "is_main": False}]}
        self.request("PUT", path, json=invalid, expected=422)
        work = self.request("PUT", path, json={**body, "country": "Япония"})["work"]
        self.assertEqual(work["country"], "Япония")

        image = io.BytesIO()
        Image.new("RGB", (10, 10), "teal").save(image, "PNG")
        cover = self.request("PUT", f"{path}/cover", files={"file": ("cover.png", image.getvalue(), "image/png")})[
            "cover_url"
        ]
        self.assertEqual(self.client.get(cover).headers["content-type"], "image/webp")
        self.request("PUT", f"{path}/cover", files={"file": ("bad.txt", b"bad", "text/plain")}, expected=415)
        self.assertEqual(self.request("GET", path)["work"]["cover_url"], cover)
        self.request("DELETE", f"{path}/cover", expected=204)
        self.assertEqual(self.client.get(cover).status_code, 404)

    def test_adaptations_merge_and_unlink(self):
        first, second, third, fourth = map(str, self.works[:4])
        first_path = f"/admin/works/{first}/adaptations"
        self.request("POST", first_path, json={"work_id": first}, expected=422)
        self.request("POST", f"/admin/works/{third}/adaptations", json={"work_id": fourth})
        linked = self.request("POST", first_path, json={"work_id": third})
        self.assertEqual({row["id"] for row in linked["adaptations"]}, {second, third, fourth})
        self.assertEqual(self.request("POST", first_path, json={"work_id": third}), linked)
        self.assertEqual(self.request("DELETE", first_path)["adaptations"], [])
        self.assertEqual({row["id"] for row in self.request("GET", f"/works/{second}")["adaptations"]}, {third, fourth})

    def test_edits_survive_import_and_update_rating_signals(self):
        entry = self.add(status="completed", rating=5)
        original_tags = {row["tag"]["id"] for row in entry["signals"]}
        self.assertIn(str(self.tags[0]), original_tags)
        work_id = str(self.works[0])
        path = f"/admin/works/{work_id}"
        body = {
            "title": "Название из админки",
            "type": "book",
            "tags": [{"tag_id": str(self.tags[2]), "is_main": True}],
        }
        self.request("PUT", path, json=body)
        changed = self.request("GET", f"/me/library/{entry['id']}")
        self.assertEqual([row["tag"]["id"] for row in changed["signals"]], [str(self.tags[2])])

        tag_path = f"/admin/tags/{self.tags[2]}"
        old_name = self.request("GET", path)["work"]["tags"][0]["name"]
        new_name = f"Признак {uuid4().hex[:8]}"
        self.request("PUT", tag_path, json={"name": new_name})
        try:
            with tempfile.TemporaryDirectory() as directory:
                catalog = Path(directory) / "works.json"
                catalog.write_text(
                    json.dumps({"works": [{"id": work_id, "title": "Название из файла", "type": "book"}]}),
                    encoding="utf-8",
                )
                load(catalog)
            work = self.request("GET", path)["work"]
            self.assertEqual(work["title"], body["title"])
            self.assertEqual(work["tags"][0]["name"], new_name)
            duplicate = self.request("POST", "/admin/tags", expected=409, json={"name": new_name.upper()})
            self.assertEqual(duplicate["error"]["code"], "REFERENCE_EXISTS")
        finally:
            self.request("PUT", tag_path, json={"name": old_name})
