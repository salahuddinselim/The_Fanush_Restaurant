"""Booking rules: opening hours, closed days and Perth time."""
import sys
import unittest
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main, models
from app.database import get_db
from app.limiter import limiter
from app.schemas import PERTH


class ReservationTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        models.Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        with self.Session() as db:
            db.add(models.BusinessHour(day_of_week=0, is_closed=True))
            for day in range(1, 7):
                db.add(models.BusinessHour(day_of_week=day, open_time="10:30", close_time="21:00", is_closed=False))
            db.commit()

        def _db():
            with self.Session() as db:
                yield db

        main.app.dependency_overrides[get_db] = _db
        main._request_counts.clear()
        limiter.reset()
        self.client = TestClient(main.app, raise_server_exceptions=False)

    def tearDown(self):
        main.app.dependency_overrides.clear()
        limiter.reset()
        self.engine.dispose()

    def _next(self, weekday):
        today = datetime.now(PERTH).date()
        return (today + timedelta(days=(weekday - today.weekday()) % 7 or 7)).isoformat()

    def _book(self, date, time):
        return self.client.post("/reservations", json={
            "name": "Guest", "email": "guest@example.com", "date": date, "time": time, "party_size": 2,
        })

    def test_booking_inside_opening_hours_is_saved_as_pending(self):
        response = self._book(self._next(4), "19:00")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["status"], "pending")

    def test_closed_day_is_rejected_with_a_readable_reason(self):
        response = self._book(self._next(0), "19:00")
        self.assertEqual(response.status_code, 422)
        self.assertIn("closed on Mondays", response.json()["detail"])

    def test_time_outside_opening_hours_is_rejected(self):
        self.assertEqual(self._book(self._next(4), "09:00").status_code, 422)
        self.assertEqual(self._book(self._next(4), "21:00").status_code, 422)

    def test_impossible_time_and_past_date_are_rejected(self):
        self.assertEqual(self._book(self._next(4), "29:75").status_code, 422)
        yesterday = (datetime.now(PERTH).date() - timedelta(days=1)).isoformat()
        self.assertEqual(self._book(yesterday, "19:00").status_code, 422)


if __name__ == "__main__":
    unittest.main()
