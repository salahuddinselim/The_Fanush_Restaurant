# The Fanus Restaurant — Full-Stack Website

The website and admin panel for The Fanus Restaurant in Gosnells, Western Australia. Visitors can browse the menu, check opening hours and request a table. Staff manage everything from a private admin panel. Built with **Angular 21** and **FastAPI + SQLite**.

| Public site | Admin panel |
|---|---|
| ![Home page with the Reserve a Table button](docs/screenshots/home-hero.jpg) | ![Admin dashboard with booking counts](docs/screenshots/admin-dashboard.jpg) |
| ![Menu with category tabs, dishes and prices](docs/screenshots/home-menu.jpg) | ![Reservations list with confirm and cancel buttons](docs/screenshots/admin-reservations.jpg) |

More pictures are in [Screenshots](#screenshots). The bookings shown are made-up examples. To put the site online, follow [deploy/DEPLOY.md](deploy/DEPLOY.md).

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Features](#features)
3. [Project Structure](#project-structure)
4. [Design System](#design-system)
5. [Icons](#icons)
6. [Animations](#animations)
7. [Getting Started](#getting-started)
8. [Admin Panel](#admin-panel)
9. [API Reference](#api-reference)
10. [Configuration](#configuration)
11. [Security](#security)
12. [Screenshots](#screenshots)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | Angular 21 · standalone components · lazy routes · prerendered public pages |
| Styling | SCSS · CSS custom properties · Playfair Display + Inter |
| Icons | Inline SVG sprite in `index.html`, no icon CDN |
| Backend | FastAPI · Uvicorn · Pydantic 2 |
| Database | SQLite through SQLAlchemy 2.1 |
| Sign-in | JWT (PyJWT) in an HttpOnly cookie · bcrypt password hashes |
| Rate limiting | slowapi |
| Map | OpenStreetMap embed, no API key |
| Photos | Gallery photos of the restaurant, served by the API. The home page banner and some dishes use Unsplash stock photos; dishes without a photo show an icon |

---

## Features

### Public site

- **Home, menu, booking and visit pages** with their own titles and descriptions (`/`, `/menu`, `/book`, `/visit`)
- **Menu** with category tabs, live search and a detail view for each dish
- **Gallery** of the dining room and dishes
- **Booking form** with checks on every field, the date and the opening hours
- **Visit section** with an open/closed label, opening hours, contact details and map
- **Reviews**, shown only after staff approve them
- **Mobile layout** with a bottom navigation bar

### Admin panel (sign-in required)

- **Dashboard**: booking counts, recent bookings and shortcuts
- **Reservations**: confirm, cancel or delete bookings
- **Menu**: add, edit and delete dishes and categories, upload dish photos, show or hide a whole category
- **Gallery**: upload and remove photos
- **Opening hours**: times or "closed" for each day
- **Reviews**: approve, hide or delete
- **Site settings**: name, contact details, social links and text
- **Change password**: under Site Settings

### Technical

- Public pages are prerendered, so search engines and link previews get full HTML
- Schema.org restaurant and menu data, Open Graph tags and a sitemap
- Optional email alert to the restaurant for each new booking (off until a mail account is configured)
- Keyboard navigation, ARIA labels and `prefers-reduced-motion` support

---

## Project Structure

```
restaurant-site/
├── backend/
│   ├── app/
│   │   ├── main.py          # App, CORS, security headers, /health, /page/home
│   │   ├── models.py        # Database tables
│   │   ├── schemas.py       # Request and response validation
│   │   ├── auth.py          # Password hashing, password rules, sessions
│   │   ├── database.py      # SQLite connection and setup
│   │   ├── limiter.py       # Rate limiter
│   │   ├── notify.py        # Optional booking emails
│   │   ├── routers/         # auth, config, gallery, hours, menu, reservations, reviews
│   │   └── utils/           # Photo upload checks
│   ├── static/photos/       # Restaurant photos
│   ├── tests/
│   ├── seed.py              # Creates the admin user and starting content
│   ├── backup.py            # Backs up the database and uploads
│   └── requirements.txt
├── frontend/
│   ├── scripts/             # check-prerender.mjs, set-domain.mjs
│   └── src/
│       ├── index.html       # App shell, SEO tags, icon sprite
│       ├── styles.scss      # Global styles and colours
│       └── app/
│           ├── public/home/ # Public pages
│           ├── admin/       # login, dashboard, reservations, menu, gallery, hours, reviews, config
│           ├── core/        # API and auth services, route guard, SEO
│           └── shared/      # Admin layout, icon component
├── deploy/                  # DEPLOY.md, Caddyfile, service file, make_release.py
├── docs/screenshots/        # Pictures used in this README
└── ecosystem.config.cjs     # PM2 setup for local development
```

---

## Design System

| Token | Value | Usage |
|---|---|---|
| `--wine` | `#7a1f2b` | Primary brand, buttons, active states |
| `--wine-dark` | `#5c1620` | Hover states |
| `--gold` | `#c08a2e` | CTA buttons, decorative accents |
| `--gold-soft` | `#e0b45f` | Hero stats, feature headings |
| `--cream` | `#faf6f0` | Page background |
| `--cream-2` | `#f3ece1` | Section alternates |
| `--ink` | `#1c1512` | Body text |

**Fonts:** Playfair Display (headings, 600–800 weight) · Inter (body, 400–700 weight)

---

## Icons

Icons are SVG symbols inside `frontend/src/index.html`, drawn by `shared/icon.component.ts`. No icon library or CDN is needed. To add one, add a `<symbol id="i-name">` to `index.html` and use that name with the icon component.

---

## Animations

- **Hero entrance** — Ken Burns bg zoom + staggered fade-up (0.15 s–0.75 s delays)
- **Scroll reveal** — IntersectionObserver triggers `.reveal` / `.reveal-left` / `.reveal-right` / `.reveal-scale` on scroll
- **About section** — images slide from left, copy from right, badge pills stagger
- **Category nav** — sticky bar pop animation; active tab highlighted
- **Menu cards** — image scale + shadow on hover; card click opens detail modal
- **Feature strip** — 3 cells stagger in with 0.13 s intervals
- **Visit section** — icon wiggle on hover, map scale on hover
- **Forms** — card shadow lift on hover, success panel pulse
- Respects `prefers-reduced-motion`

---

## Getting Started

### Prerequisites

| Tool | Version |
|---|---|
| Python | 3.10 or 3.11 |
| Node.js | 20.19+, 22.12+ or 24+ |
| npm | 9+ |

---

### 1 — Clone the repo

```bash
git clone https://github.com/salahuddinselim/The_Fanush_Restaurant.git
cd The_Fanush_Restaurant
```

---

### 2 — Start the Backend (FastAPI)

```bash
# Navigate to backend folder
cd backend

# Create a virtual environment
python -m venv .venv

# Activate it
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# Windows (Git Bash / CMD):
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create the signing key (once). Keep this file private; git ignores it.
python -c "import secrets; open('.jwt-secret', 'w').write(secrets.token_hex(32))"

# Choose the first admin password
# Windows (PowerShell):
$env:ADMIN_INIT_PASSWORD = Read-Host "Admin password"
# macOS / Linux:
read -rs ADMIN_INIT_PASSWORD && export ADMIN_INIT_PASSWORD

# Create the database, starting content and admin user
python seed.py

# Start the development server
uvicorn app.main:app --reload --port 8001
```

The API is now running at:
- `http://localhost:8001` — API root
- `http://localhost:8001/docs` and `/redoc` — API documentation, only when the server runs with `DEBUG=true`

> **Note:** set `ADMIN_INIT_PASSWORD` (12 or more characters, with upper and lower case letters, a number and a special character) before running `seed.py`. It creates `restaurant.db` with the menu, opening hours, gallery and an `admin` user. Running it again only fills in missing data, **and resets the admin password** to the one you set.

---

### 3 — Start the Frontend (Angular)

Open a **new terminal** (keep the backend running):

```bash
# From the project root
cd frontend

# Install dependencies
npm install

# Start the development server
npm start
```

The site is now available at `http://localhost:4200`.

Changes to any `.ts`, `.html`, or `.scss` file are hot-reloaded automatically.

---

### 4 — Build for Production

**To put the site online, follow [deploy/DEPLOY.md](deploy/DEPLOY.md).** The notes below explain the build and cover nginx.

```bash
cd frontend
npm run build
```

Output goes to `frontend/dist/frontend/browser/`. Serve these static files with Nginx, Caddy, or any static file host.

`/`, `/menu`, `/book` and `/visit` are prerendered to static HTML, so **the API must be running on `localhost:8001` during the build**. The build fails if it isn't. Visitors always get live menu and hours from the API, but search engines may read the built HTML, so rebuild after changing prices, dishes or opening hours.

`/admin/*` is browser-only and must fall back to `index.csr.html`. The `/menu` page shares a prefix with the API's `/menu/...` endpoints, so proxy those two endpoints by name, never all of `/menu/`:

```nginx
client_max_body_size 6m;   # photo uploads can be 5 MB; nginx allows 1 MB by default
proxy_set_header Host $host;
proxy_set_header X-Forwarded-For $remote_addr;   # without this, all visitors share one booking and login limit
proxy_set_header X-Forwarded-Proto $scheme;

location ~ ^/(config|hours|gallery|reviews|reservations|auth|page|static|health)(/|$) { proxy_pass http://127.0.0.1:8001; }
location ~ ^/menu/(categories|items)(/|$) { proxy_pass http://127.0.0.1:8001; }
location /admin { try_files $uri /index.csr.html; }
location / { try_files $uri $uri/index.html =404; }
```

In production, run the API behind that proxy with `PRODUCTION=true` and `CORS_ALLOW_ORIGINS=https://www.fanusrestaurant.com.au`, bound to localhost and without `--reload`:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Back up `backend/restaurant.db` and `backend/static/uploads/`: together they hold all bookings, menu data and photos.

---

## Admin Panel

### Login

| Field | Value |
|---|---|
| URL | `http://localhost:4200/admin/login` |
| Username | `admin` |
| Password | the `ADMIN_INIT_PASSWORD` you chose when seeding |

> To change the password, sign in and use **Site Settings → Change Password**. If it is forgotten, run `seed.py` again with a new `ADMIN_INIT_PASSWORD`. Bookings and menu edits are kept.

### Admin sections

| Path | Description |
|---|---|
| `/admin/dashboard` | Overview and stats |
| `/admin/config` | Restaurant details, contact, social links and password |
| `/admin/hours` | Opening hours per day |
| `/admin/menu` | Categories and menu items; show or hide a whole category |
| `/admin/reservations` | View and manage bookings |
| `/admin/gallery` | Upload and remove gallery photos |
| `/admin/reviews` | Approve, hide or delete guest reviews. Nothing is public until approved |

All `/admin/*` routes are protected by an Angular route guard that checks the session with the API. The JWT lives in an HttpOnly cookie that scripts cannot read. Navigating to any admin page without logging in redirects to `/admin/login`.

---

## API Reference

Base URL: `http://localhost:8001`

All `(auth)` endpoints need the `session_token` cookie set by `/auth/login`.

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/auth/login` | Sets the session cookie | No (5 per minute) |
| `GET` | `/auth/me` | Checks the session | Yes |
| `POST` | `/auth/change-password` | Changes the password and signs out other devices | Yes (5 per minute) |
| `POST` | `/auth/logout` | Ends the session | No |

**Request body:**
```json
{ "username": "admin", "password": "your-password" }
```

---

### Config

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/config` | Public restaurant settings | No |
| `PUT` | `/config` | Update settings | Yes |

**Public keys returned by GET:**
`restaurant_name`, `tagline`, `description`, `address`, `phone`, `email`, `hero_image_url`, `logo_url`, `location_label`, `cta_text`, `parking_info`, `instagram_url`, `facebook_url`

**PUT request body:**
```json
{
  "items": [
    { "key": "restaurant_name", "value": "The Fanus Restaurant" },
    { "key": "phone", "value": "+61 411 074 381" }
  ]
}
```

---

### Opening Hours

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/hours` | List all opening hours | No |
| `PUT` | `/hours/{id}` | Update one day | Yes |

---

### Menu

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/menu/categories` | Visible categories with their dishes | No |
| `GET` | `/menu/items` | Dishes in visible categories | No |
| `GET` | `/menu/categories/all` | All categories, including hidden ones | Yes |
| `POST` | `/menu/categories` | Create a category | Yes |
| `PUT` | `/menu/categories/{id}` | Update, show or hide a category | Yes |
| `DELETE` | `/menu/categories/{id}` | Delete a category | Yes |
| `POST` | `/menu/items` | Add a dish | Yes |
| `PUT` | `/menu/items/{id}` | Update a dish | Yes |
| `DELETE` | `/menu/items/{id}` | Delete a dish | Yes |
| `POST` / `DELETE` | `/menu/items/{id}/image` | Upload or remove a dish photo | Yes |

---

### Reservations

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/reservations` | Create a reservation | No (5 per day per visitor) |
| `GET` | `/reservations?skip=0&limit=50` | List reservations (paginated) | Yes |
| `PUT` | `/reservations/{id}` | Update status (pending/confirmed/cancelled) | Yes |
| `DELETE` | `/reservations/{id}` | Delete a reservation | Yes |

**POST request body:**
```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "phone": "+61 400 000 000",
  "date": "2026-12-25",
  "time": "19:00",
  "party_size": 4,
  "notes": "Window seat if possible"
}
```

---

### Gallery

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/gallery` | Visible photos | No |
| `GET` | `/gallery/all` | All photos | Yes |
| `POST` | `/gallery` | Upload a photo | Yes |
| `PUT` | `/gallery/{id}` | Update a photo | Yes |
| `DELETE` | `/gallery/{id}` | Remove a photo | Yes |

---

### Reviews

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/reviews` | Approved reviews | No |
| `POST` | `/reviews` | Send a review, hidden until approved | No (3 per hour) |
| `GET` | `/reviews/all` | All reviews | Yes |
| `PUT` | `/reviews/{id}` | Approve or hide | Yes |
| `DELETE` | `/reviews/{id}` | Delete | Yes |

---

### Health

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Returns `{"status": "ok"}` |
| `GET` | `/page/home` | All public content in one request |

---

## Configuration

### Frontend API URL

The frontend reads the backend URL in this priority order:

1. `<meta name="api-url" content="https://api.example.com">` in `index.html`
2. `window.RESTAURANT_API_URL = 'https://api.example.com'` before Angular boots
3. Defaults to `http://localhost:8001` when served from `localhost` / `127.0.0.1`
4. Defaults to same-origin paths (`/config`, `/menu/...`) on any other host

### CORS

The backend allows `http://localhost:4200` and `http://127.0.0.1:4200` by default.

For a deployed split-host setup, pass a comma-separated list before starting Uvicorn:

```bash
CORS_ALLOW_ORIGINS=https://restaurant.example.com uvicorn app.main:app
```

### Signing key

The API needs a secret of at least 32 characters, from `JWT_SECRET_KEY` or `backend/.jwt-secret`, and won't start without one. Never commit it. On a server, set it as described in [deploy/DEPLOY.md](deploy/DEPLOY.md).

---

## Security

| Feature | Detail |
|---|---|
| Passwords | 12+ characters with upper and lower case, a number and a special character; stored as bcrypt hashes |
| Sessions | 30-minute HttpOnly, SameSite=Strict cookie; Secure in production. Changing the password ends other sessions |
| Rate limits | Sign-in, password change, bookings and reviews, per visitor |
| Access | Bookings, hidden content and every admin change need a signed-in session |
| Public settings | `/config` returns only a fixed list of public fields |
| Reviews | Never public until approved |
| Uploads | File type and size are checked |
| API docs | Off unless `DEBUG=true` |

The database, signing key, uploads and backups are ignored by git. Please report security problems to the repository owner privately, not in a public issue.

---

## Screenshots

Taken from a test copy with made-up bookings.

### Public site

**Home**

![Home page with the Reserve a Table and View Full Menu buttons](docs/screenshots/home-hero.jpg)

**Our story**

![Our Story section beside a photo of the dishes](docs/screenshots/home-about.jpg)

**Gallery**

![Six photos of the dining room and dishes](docs/screenshots/home-gallery.jpg)

**Menu**

![Menu with category tabs, dish cards and prices](docs/screenshots/home-menu.jpg)

**Visit and opening hours**

![Address, phone, parking and weekly opening hours](docs/screenshots/home-visit.jpg)

**Booking form**

![Booking form with guest count, date and time](docs/screenshots/home-reservation.jpg)

**On a phone**

<p>
  <img src="docs/screenshots/mobile-home.jpg" width="280" alt="Home page on a phone">
  <img src="docs/screenshots/mobile-menu.jpg" width="280" alt="Menu on a phone">
</p>

### Admin panel

**Sign in**

![Admin sign-in form](docs/screenshots/admin-login.jpg)

**Dashboard**

![Dashboard with booking counts, chart and quick actions](docs/screenshots/admin-dashboard.jpg)

**Reservations**

![Three sample bookings with confirm, cancel and delete buttons](docs/screenshots/admin-reservations.jpg)

**Menu manager**

![Menu categories and the form to add a dish](docs/screenshots/admin-menu.jpg)

**Site settings**

![Restaurant details form](docs/screenshots/admin-config.jpg)

**Change password**

![Password form with a live checklist of the rules](docs/screenshots/admin-change-password.jpg)

---

*Built with Angular 21 + FastAPI · Gosnells, Western Australia*
