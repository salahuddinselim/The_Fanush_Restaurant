"""Optional email alert to the restaurant when a booking arrives. Off until SMTP_HOST and BOOKING_ALERT_TO are set."""
import logging
import os
import smtplib
import ssl
from email.message import EmailMessage

logger = logging.getLogger("restaurant")


def booking_alert(booking: dict) -> None:
    host, to = os.getenv("SMTP_HOST"), os.getenv("BOOKING_ALERT_TO")
    if not host or not to:
        return
    user = os.getenv("SMTP_USER", "")
    one_line = {k: " ".join(str(v or "-").split()) for k, v in booking.items()}
    message = EmailMessage()
    message["Subject"] = "New booking request: {date} {time}, {party_size} guests".format(**one_line)
    message["From"] = os.getenv("SMTP_FROM") or user or to
    message["To"] = to
    message["Reply-To"] = one_line["email"]
    message.set_content(
        "Ref: FAN-{id}\nName: {name}\nDate: {date} {time}\nGuests: {party_size}\n"
        "Phone: {phone}\nEmail: {email}\nNotes: {notes}\n\n"
        "This is a request. Confirm it with the guest, then mark it in the admin panel.\n".format(**one_line)
    )
    try:
        with smtplib.SMTP(host, int(os.getenv("SMTP_PORT", "587")), timeout=15) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            if user:
                smtp.login(user, os.getenv("SMTP_PASSWORD", ""))
            smtp.send_message(message)
    except Exception:
        # The booking is already saved; a mail problem must not affect the guest.
        logger.exception("Booking alert email failed id=%s", one_line["id"])
