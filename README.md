# WatchBoard

A personal board for the movies, TV shows, and anime you want to watch, and the ones you already have. Server-rendered with Flask and Jinja2, fast, mobile-friendly, and built for one thing: keeping your watchlist actually organized.

Built by **Girish D. Sakpal**.

## Pages

### 🏠 Landing
The public marketing page: a quick pitch for what WatchBoard does, a feature rundown, and sign up / log in entry points. Logged-in visitors are redirected straight to their dashboard.

<p align="center">
  <img src="app/static/screenshots/landing.png" alt="WatchBoard Landing Page" width="850">
</p>

### 🔐 Log in
Username-and-password auth, no email required. A signed JWT is set as an httpOnly cookie on success. From there, every page knows who's logged in with no server-side session store to manage.

<p align="center">
  <img src="app/static/screenshots/login.png" alt="WatchBoard Log In Page" width="850">
</p>

### 📋 Dashboard
The main board. Every title lives on your **Wishlist** or in your **Watched** list, shown as a grid of poster cards. From here you can:
- See a KPI strip: total titles, wishlist count, watched count, completion %
- See a **stacked bar** showing your library's film / series / anime split at a glance
- Search titles instantly, filter by status, media type, or **which platform it's on** (Prime, Netflix, Hotstar, YouTube, Downloaded, Zee5, Sony LIV)
- Sort by name, date added, release year, or your rating
- Mark something watched with one click, and you'll be prompted for an optional 1–10 rating right there

<p align="center">
  <img src="app/static/screenshots/dashboard.png" alt="WatchBoard Dashboard" width="850">
</p>

Dark mode is a first-class citizen, not an afterthought: toggle it from the navbar, no flash of the wrong theme on load.

<p align="center">
  <img src="app/static/screenshots/dashboard-dark.png" alt="WatchBoard Dashboard, dark mode" width="850">
</p>

### ➕ Add / Edit entry
The form behind every card. Highlights:
- **Optional TMDB search:** look up a real title to auto-fill its poster, year, and overview (the app works fine without this too; everything can be entered by hand)
- **Live poster preview:** paste an image URL and see immediately whether it actually loads
- **Tap-to-add genre and platform pills:** a curated set of common genres and streaming platforms you can tap instead of typing, while still allowing free text
- **Half-star ratings:** rate 1–10, displayed everywhere as a proper 5-star scale with half-star precision (a 9/10 shows as 4½ stars, not a rounded-up 5)

<p align="center">
  <img src="app/static/screenshots/add-entry.png" alt="WatchBoard Add Entry Form" width="850">
</p>

### 📊 Insights
A dedicated analytics page (`/board/insights`) built entirely from your own board data:
- KPI strip: completion rate, average rating, total titles
- **Activity over the last 12 months:** titles added vs. titles watched, by month
- **Library mix:** film / series / anime as a share of your board
- **Rating distribution:** how your 1–10 ratings are spread out
- **Top genres** and a **full rated list** (top 5, expandable to everything you've rated)

Every chart here is computed server-side in Python and rendered as plain SVG/CSS, deliberately not a JS charting library, so nothing on this page can silently fail to load if a script from a CDN doesn't come through.

<p align="center">
  <img src="app/static/screenshots/insights.png" alt="WatchBoard Insights Dashboard" width="850">
</p>

## Features

- **Username-based accounts:** sign up and log in with a username and password, no email required.
- **Two shelves:** every title lives on your Wishlist or in your Watched list.
- **Search, filter, and sort:** by status, media type, or streaming platform; search titles instantly; sort by name, date added, release year, or your rating.
- **Optional TMDB lookup:** auto-fill poster, year, and overview while adding a title (works without it too, you can add anything manually).
- **Genre and platform tags:** tap-to-add pills for common genres and streaming services, or type your own.
- **Half-star ratings:** a proper 5-star display with half-star precision, not just rounded whole stars.
- **Insights dashboard:** completion rate, rating distribution, genre breakdown, library mix, and month-over-month activity, rendered as dependency-free SVG/CSS.
- **Private by default:** every account's board is scoped to that account only.
- **One owner account:** an optional "owner" login, configured purely through environment variables, with no database row of its own. It unlocks a small internal panel showing account activity, not linked anywhere a regular user can see it.
- **Responsive UI:** a clean, modern interface that works just as well on a phone as it does on a desktop.
- **Dark / light mode:** a persisted theme toggle in the navbar, applied before first paint to avoid a flash of the wrong theme.
- **Installable:** a proper favicon set and web app manifest, so "Add to Home Screen" works correctly on both Android and iOS.

## Tech stack

- **Backend:** Flask 3, Jinja2 templates, application-factory pattern with per-feature blueprints
- **Auth:** JWT stored in an httpOnly cookie, passwords hashed with bcrypt
- **Database:** SQLite for local development, PostgreSQL in production (Supabase), picked automatically from `DATABASE_URL`, using `psycopg` (v3); the same route code runs unmodified against either backend
- **Rate limiting:** Flask-Limiter on auth endpoints
- **Frontend:** Plain HTML/CSS/JS: no framework, no build step, no external charting library
- **Charts:** Hand-built SVG and CSS, computed server-side in Python

## Getting started

### 1. Clone and install dependencies

\`\`\`bash
git clone <your-fork-url>
cd WatchBoard
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
\`\`\`

### 2. Configure environment variables

Copy the example file and fill in your own values:

\`\`\`bash
cp .env.example .env
\`\`\`

| Variable          | Required | Description                                                                 |
|-------------------|----------|-------------------------------------------------------------------------------|
| \`JWT_SECRET\`      | Yes      | Long random string used to sign session tokens. App refuses to start without it. |
| \`DATABASE_URL\`    | No       | Defaults to a local SQLite file. Set to a \`postgres://...\` URL in production. |
| \`DATABASE_SSL\`    | No       | Set to \`false\` to disable SSL when connecting to Postgres. Defaults to \`true\`.|
| \`OWNER_USERNAME\`  | No       | Username for a personal "owner" login, checked against env vars only.        |
| \`OWNER_PASSWORD\`  | No       | Password for the owner login. Both \`OWNER_USERNAME\` and \`OWNER_PASSWORD\` must be set to enable it. |
| \`OWNER_NAME\`      | No       | Display name shown for the owner account.                                     |
| \`TMDB_API_KEY\`    | No       | Enables the title search/autofill box on the "Add entry" page.               |
| \`FLASK_ENV\`       | No       | \`development\` (default) or \`production\`. Controls whether the session cookie is marked \`Secure\`. |
| \`PORT\`            | No       | Port the dev server listens on. Defaults to \`5000\`.                          |

> **Heads up:** if you set \`OWNER_USERNAME\` to something like \`admin\` or your own first name, don't sign up a *regular* account with that same username. The login route checks the owner path first, so it'll be treated as an owner login attempt with the wrong password instead of a normal one.

### 3. Run it

\`\`\`bash
python run.py
\`\`\`

The app starts at \`http://localhost:5000\` and creates its tables automatically on first run, including running any schema migrations added since your database was first created, so pulling a newer version of the app and restarting is always safe.

## Project structure

\`\`\`
app/
├── db/                        # Database abstraction + SQLite/Postgres schemas + migrations
├── routes/
│   ├── marketing.py           # Public landing page
│   ├── auth.py                # Signup, login (incl. owner), logout
│   ├── board.py                # Dashboard, entry CRUD, Insights analytics
│   ├── titles.py               # Optional TMDB search proxy
│   └── owner.py                 # Owner-only account activity panel
├── static/
│   ├── css/                    # One stylesheet per page/feature
│   ├── js/                       # entry_form.js: TMDB search, poster preview, genre/platform pills
│   ├── img/                       # Favicon set + PWA icons
│   ├── screenshots/                # Images used in this README
│   └── manifest.json                 # Web app manifest (Add to Home Screen)
├── templates/                    # Jinja2 templates, one per page + shared macros
├── utils/                          # JWT helpers, auth decorator, current-user resolver
└── __init__.py                       # App factory
\`\`\`

## Authentication

Accounts are created with a **username** (3–30 characters: letters, numbers, dots, underscores, or hyphens), a display name, and a password (minimum 8 characters). Passwords are hashed with bcrypt before storage. On login, a signed JWT is set as an httpOnly cookie and used to identify the user on every request; there's no server-side session store to manage.

## Deployment

WatchBoard is designed to deploy cleanly to platforms like Render: set \`DATABASE_URL\` to a Postgres connection string (a Supabase Session Pooler URL works well and is IPv4-compatible), set \`FLASK_ENV=production\`, provide the required environment variables above, and run with \`gunicorn run:app\`. Postgres connectivity is provided by \`psycopg\` (v3); no separate setup needed beyond installing \`requirements.txt\`.

## License

This project is shared for personal and educational use. Feel free to fork it and adapt it for your own watchlist.