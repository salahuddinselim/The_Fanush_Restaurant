# Putting the site online

You need a Linux server (Ubuntu 24.04, 1 GB memory is enough), the domain name, and `release/fanus-site.zip`.
The API stores bookings in a file on the server, so hosts that only serve static files (GitHub Pages, plain Netlify or Vercel) will not work.

## 1. Choose the domain (on your PC)

The site is built for `www.fanusrestaurant.com.au`, which is **not registered yet**. Register it, or use another name:

```bash
cd frontend
node scripts/set-domain.mjs www.your-domain.com.au   # skip if you keep the current name
npm ci
npm run build                                        # the API must be running on localhost:8001
python ../deploy/make_release.py
```

At the domain registrar, point both `your-domain.com.au` and `www` at the server's IP address (A records).

## 2. Prepare the server (as root)

```bash
apt update && apt install -y python3-venv unzip       # then install Caddy: https://caddyserver.com/docs/install
adduser --system --group --home /srv/fanus fanus
unzip fanus-site.zip -d /srv/fanus
mkdir -p /srv/fanus/data /srv/fanus/backend/static/uploads/menu /srv/fanus/backend/static/uploads/gallery
python3 -m venv /srv/fanus/backend/.venv
/srv/fanus/backend/.venv/bin/pip install -r /srv/fanus/backend/requirements.txt
chown -R fanus:fanus /srv/fanus/data /srv/fanus/backend/static/uploads
chmod 700 /srv/fanus/data
chmod 755 /srv/fanus

cp /srv/fanus/deploy/fanus.env.example /etc/fanus.env
chmod 600 /etc/fanus.env
openssl rand -hex 32                                  # paste into JWT_SECRET_KEY
nano /etc/fanus.env
```

## 3. Create the database and admin password

Use a password of 12 characters or more, with upper and lower case letters, a number and a special character, that is not used anywhere else.

```bash
cd /srv/fanus/backend
read -rsp "Admin password: " ADMIN_INIT_PASSWORD; echo; export ADMIN_INIT_PASSWORD
set -a; . /etc/fanus.env; set +a
runuser -u fanus --preserve-environment -- .venv/bin/python seed.py
unset ADMIN_INIT_PASSWORD
```

This creates the menu, hours and photos with no bookings. The admin can change the password in **Site Settings → Change Password**. If it is forgotten, run the same commands again: the password changes, and existing bookings and menu edits stay.

## 4. Start it

```bash
cp /srv/fanus/deploy/fanus-api.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now fanus-api
curl http://127.0.0.1:8001/health                     # {"status":"ok"}
cp /srv/fanus/deploy/Caddyfile /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy
```

Allow only ports 22, 80 and 443 through the firewall. Port 8001 must stay private.

## 5. Check it

- `/`, `/menu`, `/book` and `/visit` open over https.
- Make a test booking, confirm it at `/admin/login`, then delete it.
- Upload and remove a gallery photo.

## 6. Daily backup

Add with `crontab -e` (as root). It keeps 14 copies. Copy them off the server too.

```
15 4 * * * cd /srv/fanus/backend && DB_PATH=/srv/fanus/data/restaurant.db .venv/bin/python backup.py /srv/fanus/data/backups
```

To restore: stop `fanus-api`, put `restaurant.db` from the zip in `/srv/fanus/data/` and `uploads/` in `/srv/fanus/backend/static/`, run the `chown` line from step 2, then start it again.

## Updating later

Stop `fanus-api`, unzip the new release over `/srv/fanus`, run the `pip install` line, start `fanus-api`. Data and uploads are not in the zip, so they are kept. After changing dishes, prices or hours in the admin panel, visitors see them at once. Rebuild now and then so search engines see them too.
