"""Back up the database and uploaded photos into one zip. Safe while the site is running.

Usage: python backup.py <folder> [copies to keep, default 14]
The zip holds customers' names and contact details: store it privately.
"""
import sqlite3
import sys
import tempfile
import zipfile
from contextlib import closing
from datetime import datetime
from pathlib import Path

from app.database import _db_path as db_path

UPLOADS = Path(__file__).resolve().parent / "static" / "uploads"


def main() -> None:
    folder = Path(sys.argv[1])
    keep = int(sys.argv[2]) if len(sys.argv) > 2 else 14
    if keep < 1:
        sys.exit("Copies to keep must be 1 or more")
    if not db_path.is_file():
        sys.exit(f"Database not found: {db_path}")
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f"fanus-{datetime.now():%Y%m%d-%H%M%S}.zip"
    with tempfile.TemporaryDirectory() as tmp:
        copy = Path(tmp) / "restaurant.db"
        with closing(sqlite3.connect(db_path)) as source, closing(sqlite3.connect(copy)) as dest:
            source.backup(dest)
            if dest.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                sys.exit("Backup failed its integrity check")
        with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.write(copy, "restaurant.db")
            for photo in UPLOADS.rglob("*"):
                if photo.is_file():
                    archive.write(photo, Path("uploads") / photo.relative_to(UPLOADS))
    target.chmod(0o600)
    for old in sorted(folder.glob("fanus-*.zip"))[:-keep]:
        old.unlink()
    print(f"Saved {target}")


if __name__ == "__main__":
    main()
