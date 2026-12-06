"""Conference room API/database checks; run through validate_extensions.py."""
import os
import random
import unittest
import uuid

import app as backend


@unittest.skipUnless(os.environ.get("PROVISIONING_TEST_DB") == "yes", "disposable DB required")
class ConferenceRoomTests(unittest.TestCase):
    def setUp(self):
        self.client = backend.app.test_client()
        self.headers = {
            "Authorization": "Bearer " + backend.make_token(
                {"id": 1, "username": "admin", "role": "admin"}
            )
        }
        self.created = []

    def tearDown(self):
        for extension in self.created:
            backend.query(
                "DELETE FROM extensions WHERE context='internal' AND exten=%s",
                (extension,),
                fetch=False,
                commit=True,
            )

    def rows(self, extension):
        return backend.query(
            """SELECT id, priority, app, appdata FROM extensions
               WHERE context='internal' AND exten=%s ORDER BY priority""",
            (extension,),
        )

    def free_extension(self, exclude=()):
        for _ in range(100):
            extension = str(random.SystemRandom().randint(600, 699))
            if extension in exclude:
                continue
            if backend.query(
                "SELECT 1 FROM extensions WHERE context='internal' AND exten=%s LIMIT 1",
                (extension,),
            ):
                continue
            if extension in self.created:
                continue
            return extension
        self.fail("no free conference extension in 600-699")

    def room_name(self):
        return "room-" + uuid.uuid4().hex[:8]

    def create(self, extension=None, **overrides):
        extension = extension or self.free_extension()
        payload = {"name": self.room_name(), "extension": extension}
        payload.update(overrides)
        response = self.client.post("/api/conferences", json=payload, headers=self.headers)
        if response.status_code == 201:
            self.created.append(extension)
        return response

    def test_conference_extension_range_and_conflicts(self):
        for value in ("040", "599", "700", "60", "6aa", "6400", "", None, 640):
            response = self.client.post(
                "/api/conferences",
                json={"name": self.room_name(), "extension": value},
                headers=self.headers,
            )
            self.assertEqual(response.status_code, 400, value)

        self.assertEqual(self.create("600").status_code, 201)
        self.assertEqual(self.create("699").status_code, 201)

        response = self.create("600")
        self.assertEqual(response.status_code, 409)
        self.assertEqual(len(self.rows("600")), 3)

        duplicate_name = self.room_name()
        other = self.free_extension(exclude={"600", "699"})
        self.assertEqual(self.create(other, name=duplicate_name).status_code, 201)
        duplicate_extension = self.free_extension()
        response = self.create(duplicate_extension, name=duplicate_name)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(self.rows(duplicate_extension), [])

        response = self.client.put(
            "/api/conferences/600",
            json={"extension": "601"},
            headers=self.headers,
        )
        self.assertEqual(response.status_code, 400)

        response = self.client.post(
            "/api/conferences",
            json={"name": self.room_name(), "extension": "640", "is_active": True},
            headers=self.headers,
        )
        self.assertEqual(response.status_code, 400)

    def test_create_list_update_delete_conference_room(self):
        extension = self.free_extension()
        name = self.room_name()
        response = self.create(extension, name=name, pin="0042", max_members=12)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json["id"], extension)

        rows = self.rows(extension)
        self.assertEqual([row["priority"] for row in rows], [1, 2, 3, 4, 5])
        self.assertEqual(
            [row["app"] for row in rows],
            ["Answer", "Set", "Set", "ConfBridge", "Hangup"],
        )
        self.assertEqual(rows[1]["appdata"], "CONFBRIDGE(user,pin)=0042")
        self.assertEqual(rows[2]["appdata"], "CONFBRIDGE(bridge,max_members)=12")
        self.assertEqual(rows[3]["appdata"], name)

        response = self.client.get("/api/conferences", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        room = next(item for item in response.json if item["extension"] == extension)
        self.assertEqual(room["name"], name)
        self.assertEqual(room["pin"], "0042")
        self.assertEqual(room["max_members"], 12)
        self.assertTrue(room["editable"])
        self.assertIsNone(room["note"])

        response = self.client.put(
            f"/api/conferences/{extension}",
            json={"name": name + "-v2", "pin": "", "max_members": None},
            headers=self.headers,
        )
        self.assertEqual(response.status_code, 200)
        rows = self.rows(extension)
        self.assertEqual([row["app"] for row in rows], ["Answer", "ConfBridge", "Hangup"])
        self.assertEqual(rows[1]["appdata"], name + "-v2")

        response = self.client.put(
            f"/api/conferences/{extension}",
            json={"pin": "0007", "max_members": 8},
            headers=self.headers,
        )
        self.assertEqual(response.status_code, 200)
        rows = self.rows(extension)
        self.assertEqual(rows[1]["appdata"], "CONFBRIDGE(user,pin)=0007")
        self.assertEqual(rows[2]["appdata"], "CONFBRIDGE(bridge,max_members)=8")

        response = self.client.put(
            f"/api/conferences/{extension}",
            json={"max_members": 0},
            headers=self.headers,
        )
        self.assertEqual(response.status_code, 200)
        self.assertNotIn(
            "CONFBRIDGE(bridge,max_members)=0",
            [row["appdata"] for row in self.rows(extension)],
        )
        room = next(
            item for item in self.client.get("/api/conferences", headers=self.headers).json
            if item["extension"] == extension
        )
        self.assertIsNone(room["max_members"])

        response = self.client.delete(f"/api/conferences/{extension}", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.rows(extension), [])
        response = self.client.delete(f"/api/conferences/{extension}", headers=self.headers)
        self.assertEqual(response.status_code, 404)

    def test_demo_conference_is_not_managed(self):
        demo_rows = self.rows("040")
        if not any(row["app"] == "ConfBridge" for row in demo_rows):
            self.skipTest("demo data is disabled")
        response = self.client.get("/api/conferences", headers=self.headers)
        self.assertTrue(all(item["extension"] != "040" for item in response.json))
        self.assertEqual(
            self.client.put(
                "/api/conferences/040", json={"name": "changed"}, headers=self.headers
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.delete("/api/conferences/040", headers=self.headers).status_code,
            400,
        )
        self.assertEqual(len(self.rows("040")), len(demo_rows))
        response = self.client.post(
            "/api/conferences",
            json={"name": "demo-room", "extension": self.free_extension()},
            headers=self.headers,
        )
        self.assertEqual(response.status_code, 409)

    def test_non_canonical_conference_is_read_only(self):
        extension = self.free_extension()
        self.created.append(extension)
        name = self.room_name()
        for priority, application, arguments in (
            (1, "NoOp", "manually managed"),
            (2, "ConfBridge", name),
            (3, "Hangup", ""),
        ):
            backend.query(
                """INSERT INTO extensions (context, exten, priority, app, appdata)
                   VALUES ('internal',%s,%s,%s,%s)""",
                (extension, priority, application, arguments),
                fetch=False,
                commit=True,
            )

        response = self.client.get("/api/conferences", headers=self.headers)
        room = next(item for item in response.json if item["extension"] == extension)
        self.assertFalse(room["editable"])
        self.assertTrue(room["note"])
        self.assertEqual(
            self.client.put(
                f"/api/conferences/{extension}",
                json={"max_members": 4},
                headers=self.headers,
            ).status_code,
            409,
        )
        self.assertEqual(
            self.client.delete(
                f"/api/conferences/{extension}", headers=self.headers
            ).status_code,
            409,
        )
        self.assertEqual(len(self.rows(extension)), 3)

    def test_conference_api_requires_an_administrator(self):
        self.assertEqual(self.client.get("/api/conferences").status_code, 401)
        self.assertEqual(
            self.client.post(
                "/api/conferences",
                json={"name": self.room_name(), "extension": "640"},
            ).status_code,
            401,
        )


if __name__ == "__main__":
    unittest.main()
