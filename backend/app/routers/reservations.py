import logging
from datetime import date, datetime

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user
from ..limiter import limiter
from ..notify import booking_alert

router = APIRouter(prefix="/reservations", tags=["reservations"])
logger = logging.getLogger("restaurant.security")


DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


def _check_open(body: schemas.ReservationCreate, db: Session) -> None:
    """Reject times the restaurant is closed, using the hours set in the admin panel."""
    weekday = date.fromisoformat(body.date).weekday()
    hours = db.query(models.BusinessHour).filter(models.BusinessHour.day_of_week == weekday).first()
    if hours and hours.is_closed:
        raise HTTPException(422, f"We're closed on {DAYS[weekday]}s. Please choose another day.")
    if hours and hours.open_time and hours.close_time and not hours.open_time <= body.time < hours.close_time:
        raise HTTPException(422, f"On {DAYS[weekday]}s we're open {hours.open_time} to {hours.close_time}. Please choose another time.")
    now = datetime.now(schemas.PERTH)
    if body.date == now.date().isoformat() and body.time <= now.strftime("%H:%M"):
        raise HTTPException(422, "That time has already passed. Please choose a later time.")


@router.post("", response_model=schemas.ReservationOut, status_code=201)
@limiter.limit("5/day")
@limiter.limit("10/hour")
def create_reservation(
    request: Request,
    body: schemas.ReservationCreate,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
):
    _check_open(body, db)
    reservation = models.Reservation(**body.model_dump())
    db.add(reservation)
    db.commit()
    db.refresh(reservation)
    logger.info("Reservation created id=%s ip=%s", reservation.id, request.client.host if request.client else "unknown")
    background.add_task(booking_alert, {"id": reservation.id, **body.model_dump()})
    return reservation


@router.get("", response_model=List[schemas.ReservationOut])
def list_reservations(
    skip: int = Query(0, ge=0, le=10000),
    limit: int = Query(50, ge=1, le=1000),
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    return (
        db.query(models.Reservation)
        .order_by(models.Reservation.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.put("/{reservation_id}", response_model=schemas.ReservationOut)
def update_reservation_status(
    reservation_id: int,
    body: schemas.ReservationStatusUpdate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    r = db.query(models.Reservation).filter(models.Reservation.id == reservation_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found")
    r.status = body.status
    db.commit()
    db.refresh(r)
    logger.info("Reservation id=%s status=%s by user=%s", reservation_id, body.status, user.username)
    return r


@router.delete("/{reservation_id}")
def delete_reservation(
    reservation_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    r = db.query(models.Reservation).filter(models.Reservation.id == reservation_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found")
    db.delete(r)
    db.commit()
    logger.info("Reservation id=%s deleted by user=%s", reservation_id, user.username)
    return {"detail": "Deleted"}
