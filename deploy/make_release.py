"""Build release/fanus-site.zip from the built website and the API code.

Run `npm run build` in frontend/ first. The zip never contains the database, secrets, uploads or tests.
"""
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "frontend" / "dist" / "frontend" / "browser"
BACKEND = ROOT / "backend"

if not (SITE / "index.html").is_file():
    sys.exit("Build the website first: cd frontend && npm run build")

files = [(p, Path("site") / p.relative_to(SITE)) for p in SITE.rglob("*") if p.is_file()]
for pattern in ("app/**/*.py", "static/photos/*", "seed.py", "backup.py", "requirements.txt"):
    files += [(p, Path("backend") / p.relative_to(BACKEND)) for p in BACKEND.glob(pattern)]
files += [(ROOT / "deploy" / n, Path("deploy") / n) for n in ("Caddyfile", "fanus-api.service", "fanus.env.example", "DEPLOY.md")]

target = ROOT / "release" / "fanus-site.zip"
target.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
    for source, name in sorted(files, key=lambda f: f[1].as_posix()):
        archive.write(source, name.as_posix())
print(f"{target}  {len(files)} files  {target.stat().st_size / 1e6:.1f} MB")
