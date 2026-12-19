# Anas Yakubu — Portfolio + CMS

My personal site and the admin panel that runs it. The design is built from my illustration:
warm paper and ink, sweater green, glasses mustard and skin pink, thick inked outlines, hard
shadows and a film-grain texture. Light, dark and "match my device" modes throughout.

| Folder | What it is | Deploy to |
|---|---|---|
| `client/` | The website **and** the admin panel at `/admin` — React 19, Vite, TypeScript, Tailwind | Vercel (static) |
| `server/` | REST API — Node, Express, TypeScript, MongoDB (`anasyakubu-db`), S3 image storage | Vercel (serverless) |
| `scripts/` | `export-site-content.ts` — regenerates the server seed from the built-in content | — |

---

## 1. Run it locally

Requirements: Node 20+ and a MongoDB database (MongoDB Atlas free tier is fine).

```bash
# API
cd server
cp .env.example .env     # fill MONGODB_URI, JWT_SECRET (long random string), S3_* (section 3)
npm install
npm run seed             # admin user, settings, menus, 8 pages, 10 projects, 8 services, 3 posts
npm run dev              # http://localhost:5000/api/v1/health  →  "database": "anasyakubu-db"

# Website + admin
cd ../client
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev              # http://localhost:5173   ·   admin: http://localhost:5173/admin
```

Default login (set your own with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` before seeding, and
change the password after the first sign-in under **Admin users**):

```
admin@anasyakubu.dev / ChangeMe123!
```

**Database name.** Everything connects to `DB_NAME` (default `anasyakubu-db`) — the API, the seed
and the Vercel function — whatever the connection string says. `/api/v1/health` shows which
database is in use.

If the API can't be reached, the website still shows its built-in content, so it never goes blank.

---

## 2. Deploy both to Vercel

1. **API** — New Project → import the repo → *Root Directory* `server`, framework **Other**.
   Add every variable from `server/.env.example`:
   - `MONGODB_URI`, `DB_NAME=anasyakubu-db`, `JWT_SECRET`
   - `CLIENT_URL` = your site URL(s), comma-separated, e.g. `https://anasyakubu.vercel.app,https://anasyakubu.dev`
   - `STORAGE_DRIVER=s3` and the `S3_*` keys
   - optional: `SMTP_*` (emails for messages & bookings), `GITHUB_TOKEN` (higher GitHub rate limit)
2. **Website** — New Project → same repo → *Root Directory* `client`, framework **Vite**:
   - `VITE_API_URL=https://<your-api>.vercel.app/api/v1`
   - `VITE_SERVER_URL=https://<your-api>.vercel.app`
3. MongoDB Atlas → Network Access → allow `0.0.0.0/0` (Vercel's IPs change).
4. Run `npm run seed` once from your computer with the production `MONGODB_URI` in `server/.env`.

Open `https://<your-api>.vercel.app/api/v1/health`: it should say `"db": "connected"` and `"database": "anasyakubu-db"`.

---

## 3. Image storage (S3)

Uploads (project covers, post images, portrait…) go to S3 — Vercel can't keep files.

1. S3 → Create bucket (e.g. `anasyakubu-media`), region e.g. `us-east-1`.
2. **Permissions → Block public access** → untick "Block all public access".
3. **Bucket policy** (so the website can show the images):
   ```json
   { "Version": "2012-10-17", "Statement": [{ "Sid": "PublicRead", "Effect": "Allow", "Principal": "*",
     "Action": "s3:GetObject", "Resource": "arn:aws:s3:::anasyakubu-media/*" }] }
   ```
4. IAM → Users → create a user → attach an inline policy:
   ```json
   { "Version": "2012-10-17", "Statement": [{ "Effect": "Allow",
     "Action": ["s3:PutObject", "s3:DeleteObject", "s3:GetObject"],
     "Resource": "arn:aws:s3:::anasyakubu-media/*" }] }
   ```
   Create an access key for it.
5. In `server/.env` (and Vercel): `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.
   Leave `S3_ENDPOINT` and `S3_ACL` **empty** for Amazon S3.

Admin → **Storage** can test the connection, or switch to Cloudinary / FTP later.

---

## 4. Using the admin (`/admin`)

| Screen | What you do there |
|---|---|
| **Dashboard** | Visitors this week, live visitors, bookings to confirm, unread messages, latest activity. |
| **Analytics** | Visitors, page views, time on page, bounce rate, countries / regions / cities, top pages, referrers, devices & browsers, live visitors, every visit with location — plus CSV export. |
| **Bookings · Messages · Subscribers** | Calls booked on `/book`, the contact form inbox and newsletter sign-ups. |
| **Pages** | Every page is a stack of sections — add, reorder by dragging, hide, duplicate, edit text and look (background: paper, subtle, ink, green, mustard). Add new pages from templates. |
| **Writing** | Blog posts and articles with the rich editor: headings, lists, quotes, links, inline code, **code blocks with a language** (highlighted on the site with a copy button), **images from your library**, dividers. Topic, tags, cover, publish date (future dates stay hidden), featured flag, SEO preview, drafts. |
| **Projects** | Case studies: status (live / building / concept / archived), category (drives the Work filters), role, year, live link, **source code link**, stack, key results, gallery, problem / what I built / outcome. |
| **Services** | What you offer, each with its own page and a "Book a call about this" button. |
| **Cover Studio** | Design poster-style covers in the site's look for any project or post: pick the item, choose one of 14 templates (terminal, headline, API request, code window, invoice, messages, payments, servers, calendar, vote, gallery, steps, learning, dots), edit the text, corner label and number, pick colours from the palette, shuffle, choose a size — then **Save & set as cover** (uploads to Media → “covers” on S3 and sets it on the item) or **Download**. |
| **Media** | Upload and manage images (stored on S3). |
| **Menus** | Header and footer links. |
| **Design & Settings** | **Profile** (name, role, location, GitHub username, availability, CV link, portrait), brand images, **colours** (with separate light & dark backgrounds and a live preview), fonts (heading / body / mono), header button & announcement bar, booking hours & call types, contact & social links, footer, SEO & analytics. |
| **Storage · Admin users** | Superadmin only. |

### Sections available in the page builder
Home hero · Page header · Projects (showcase, grid or index, with filters) · Writing (latest or full index with search) · Services · Image + text · Big statement (`*words*` get the highlight) · Scrolling words · Experience timeline · Feature cards · Process steps · Tech stack · FAQ · Text · **GitHub activity** (stats, contribution calendar, latest repos — live) · Numbers · Testimonials · Logo strip · Call to action · Contact & form · Online booking · Newsletter.

### Links worth knowing
- `/book?type=project` opens the booking form on that call type (keys in Design & Settings → Booking).
- Posts live at `/writing/<slug>` (old `/blog/<slug>` links still work), projects at `/work/<slug>`, services at `/services/<slug>`.
- `/api/v1/sitemap.xml` lists every public page for search engines.

---

### Generating covers while you edit
Every image field in the editors (project cover, post cover, share images, section images) has a **Generate** button next to Library and URL. It opens the Cover Studio pre-filled from what you're editing — a post starts as a big headline cover with its title, a project gets a template matched to its words (invoices → invoice, email/SMS → messages, AI/code → code window…) with its name and number in the corners. **Save & use as cover** uploads it and fills the field; remember to press **Save** on the post or project afterwards.

The covers are drawn in your browser with `<canvas>`, so nothing extra runs on the server.

## 5. Before launch — please check

- **Starter posts.** The three posts under Writing were written as drafts in your voice (Express on Vercel, queues with SQS, the service/repository pattern). Read them, rewrite or delete.
- **Project links & years.** Live URLs, GitHub links and most years are empty — add them in Admin → Projects. Statuses for NACOS e-voting, the AWS gallery, FirstStep and HuntersPro were left blank because I didn't know them.
- **Contact details.** The email is a placeholder (`hello@anasyakubu.dev`) — set yours in Design & Settings → Contact & social and → Profile. Add your LinkedIn URL if it differs.
- **Project covers** are generated posters in the brand palette (`client/public/covers`). Replace them with screenshots whenever you like.
- **Your repository.** This zip has no git history. Copy its contents into your local clone of `anasyakubu/anasyakubu-site` (keep your `.git` folder and your own `.env` files), commit and push, then point your Vercel project at `client/`.

## 6. SEO

Every public page is prerendered to static HTML at build time with its own title, description, canonical URL, social card and structured data; unknown URLs return a real 404; `sitemap.xml`, `robots.txt` and `llms.txt` are generated from your published content. After deploying, follow **SEO-DEPLOYMENT-GUIDE.md** (environment variables, deploy hooks, Search Console, Bing).

- `SEO-AUDIT.md`: what was wrong and what changed
- `SEO-IMPLEMENTATION.md`: how it works and where to change it
- `SEO-KEYWORD-STRATEGY.md`: what each page targets, plus titles and descriptions to copy into the CMS
- `SEO-DEPLOYMENT-GUIDE.md`: setup steps
- `SEO-MAINTENANCE.md`: what to do when publishing and each month

`cd client && npm run build && npm run seo:check` validates the build.
