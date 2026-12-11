"""Review moderation, hidden menu items, booking alerts and the upgrade of older databases."""
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main, models, notify
from app.auth import get_current_user
from app.database import get_db, init_db
from app.limiter import limiter

BOOKING = {"id": 7, "name": "Ann\r\nBcc: x@evil.example", "email": "ann@example.com", "phone": None,
           "date": "2030-01-08", "time": "19:00", "party_size": 2, "notes": "Window"}


def memory_engine():
    return create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)


class ReviewTests(unittest.TestCase):
    def setUp(self):
        self.engine = memory_engine()
        init_db(self.engine)
        self.Session = sessionmaker(bind=self.engine)

        def _db():
            with self.Session() as db:
                yield db

        main.app.dependency_overrides[get_db] = _db
        main._request_counts.clear()
        limiter.reset()
        session = patch.object(main, "SessionLocal", self.Session)
        session.start()
        self.addCleanup(session.stop)
        self.client = TestClient(main.app, raise_server_exceptions=False)

    def tearDown(self):
        main.app.dependency_overrides.clear()
        limiter.reset()
        self.engine.dispose()

    def _login(self):
        main.app.dependency_overrides[get_current_user] = lambda: models.User(username="admin")

    def test_review_is_public_only_after_approval(self):
        created = self.client.post("/reviews", json={"name": "Ann", "rating": 1, "comment": "spam", "is_approved": True})
        self.assertEqual(created.status_code, 201)
        self.assertEqual(self.client.get("/reviews").json(), [])
        self.assertEqual(self.client.get("/page/home").json()["reviews"], [])

        self._login()
        self.assertFalse(self.client.get("/reviews/all").json()[0]["is_approved"])
        approve = self.client.put(f"/reviews/{created.json()['id']}", json={"is_approved": True})
        self.assertEqual(approve.status_code, 200)
        self.assertEqual(len(self.client.get("/reviews").json()), 1)
        self.assertEqual(len(self.client.get("/page/home").json()["reviews"]), 1)

    def test_moderation_needs_a_login(self):
        self.assertEqual(self.client.get("/reviews/all").status_code, 401)
        self.assertEqual(self.client.put("/reviews/1", json={"is_approved": True}).status_code, 401)

    def test_items_in_a_hidden_category_stay_private(self):
        with self.Session() as db:
            category = models.MenuCategory(name="Draft", is_active=False)
            category.items.append(models.MenuItem(name="Secret", price=1))
            db.add(category)
            db.commit()
        self.assertEqual(self.client.get("/menu/items").json(), [])
        self.assertEqual(self.client.get("/page/home").json()["categories"], [])

    def test_home_page_does_not_publish_unknown_settings(self):
        with self.Session() as db:
            db.add(models.SiteConfig(key="internal_note", value="private"))
            db.commit()
        self.assertNotIn("internal_note", self.client.get("/page/home").json()["config"])


class StaticTests(unittest.TestCase):
    def test_photos_are_cached_and_not_rate_limited(self):
        main._request_counts.clear()
        client = TestClient(main.app)
        photo = client.get("/static/photos/dining-room.webp")
        self.assertEqual(photo.status_code, 200)
        self.assertEqual(photo.headers["content-type"], "image/webp")
        self.assertIn("max-age=86400", photo.headers["cache-control"])
        self.assertEqual(len(main._request_counts), 0)


class UpgradeTests(unittest.TestCase):
    def test_older_database_gains_the_approval_column(self):
        engine = memory_engine()
        with engine.begin() as conn:
            conn.execute(text("CREATE TABLE reviews (id INTEGER PRIMARY KEY, name VARCHAR, rating INTEGER, comment TEXT, created_at DATETIME)"))
            conn.execute(text("INSERT INTO reviews (name, rating) VALUES ('Old', 5)"))
        init_db(engine)
        init_db(engine)
        with engine.begin() as conn:
            self.assertEqual(conn.execute(text("SELECT is_approved FROM reviews")).scalar(), 0)


class AlertTests(unittest.TestCase):
    def test_off_by_default(self):
        with patch.dict(os.environ, clear=True), patch.object(notify.smtplib, "SMTP") as smtp:
            notify.booking_alert(BOOKING)
        smtp.assert_not_called()

    def test_sends_over_tls_without_header_injection(self):
        env = {"SMTP_HOST": "mail.example", "BOOKING_ALERT_TO": "owner@example.com", "SMTP_USER": "u", "SMTP_PASSWORD": "p"}
        with patch.dict(os.environ, env, clear=True), patch.object(notify.smtplib, "SMTP") as smtp:
            notify.booking_alert(BOOKING)
        server = smtp.return_value.__enter__.return_value
        server.starttls.assert_called_once()
        message = server.send_message.call_args.args[0]
        self.assertEqual(message["To"], "owner@example.com")
        self.assertIsNone(message["Bcc"])
        self.assertIn("FAN-7", message.get_content())

    def test_mail_failure_does_not_raise(self):
        env = {"SMTP_HOST": "mail.example", "BOOKING_ALERT_TO": "owner@example.com"}
        with patch.dict(os.environ, env, clear=True), patch.object(notify.smtplib, "SMTP", side_effect=OSError("down")):
            notify.booking_alert(BOOKING)


if __name__ == "__main__":
    unittest.main()
