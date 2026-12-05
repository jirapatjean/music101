# Music 101

A Thai-first beginner music-learning web app. Drums, guitar, piano, and bass are presented equally, and the lessons use visual diagrams: piano keyboards with the keys to press highlighted, guitar chord-grip charts, and bass fret-number tabs.

**Live site:** [https://music-101-prototype.vercel.app](https://music-101-prototype.vercel.app)

The earlier address, [https://music101-drums-prototype.vercel.app](https://music101-drums-prototype.vercel.app), still works and serves the same site. Both are aliases of one Vercel deployment. Sign-in sessions are per address, so an account created on one address needs a fresh login on the other.

This repository is a public showcase of how the site handles sign-up, login, and three-tier lesson access. It is not the full production tree: lesson bodies, encryption keys, and deployment secrets are not included.

## เกี่ยวกับโปรเจกต์

Music 101 เป็นเว็บเรียนดนตรีสำหรับมือใหม่ ครอบคลุมกลอง กีตาร์ เปียโน และเบส เท่า ๆ กัน หน้า “บทเรียนทั้งหมด” แสดงทั้งสี่เครื่องพร้อมบทของแต่ละเครื่อง เปียโนใช้รูปคีย์บอร์ดไฮไลต์คีย์ที่ต้องกด กีตาร์ใช้ตารางคอร์ด และเบสใช้แท็บเลขช่อง มีทั้งบทที่อ่านได้โดยไม่ต้องสมัคร บทที่ต้องมีบัญชีฟรี และบทที่ต้องมีสิทธิ์แบบชำระเงิน

เว็บจริงเปิดให้เข้าดูได้แล้วที่ลิงก์ด้านบน บทที่ 3 “เพลงจริง” ของกลองยังรอตัดสินใจและยังไม่เปิดให้เรียน ระบบจ่ายเงินยังปิดอยู่ และยังไม่ประกาศราคา วางแผนเปิดตัวอย่างเป็นทางการช่วงต้นปี 2027

งานนี้เป็นของ Jirapat Piyapanee (จีน) รหัสในรีโปนี้เป็นตัวอย่างสถาปัตยกรรม ไม่ใช่โอเพนซอร์ส ดูรายละเอียดใน [LICENSE](LICENSE)

## Three-tier access

Each lesson unit is one of three tiers:

| Tier | Who can read the body | What a visitor sees |
| --- | --- | --- |
| **Public** | Anyone, no account | The lesson itself |
| **Account** | Anyone with a free username/password account | A short sign-up prompt if they are signed out; the lesson after they register or log in |
| **Paid** | Accounts with a paid grant | The title and table of contents stay visible; the body stays locked until a grant is present |

In the current pre-launch build, public units include drums 1.1–1.2, the intro and step 1 of guitar, piano, and bass, and shared pages such as chords. Account-tier examples include drums 1.3–1.4 and step 2 of the guitar, piano, and bass pages. Paid-tier examples include drums 1.5 and step 3 of those pages. Chapter 3 of the drums track (real songs) is marked “pending decision” and cannot be opened by anyone. The exact split can still change before launch.

Checkout is disabled on the live site. There is no live payment, and the `/join` page shows a price placeholder (“ราคาเร็ว ๆ นี้” / “price coming soon”) rather than a firm price.

## Screenshots

From the live production site. Unless noted, the shots are signed out.

**Landing page (mobile)**

![Music 101 landing page on a mobile screen](docs/screenshots/landing-mobile.svg)

**Landing page (desktop)** — the practice room lists all four instruments

![Music 101 landing page on a desktop screen](docs/screenshots/landing-desktop.svg)

**All lessons — four instruments side by side**

![The lessons menu with drums, guitar, piano, and bass shown equally, each with its own chapters](docs/screenshots/lessons-menu.svg)

**Drums chapter 3 — real songs marked “pending decision”, greyed out and not openable**

![Drums chapter 3 with its three songs struck through and marked as pending a decision](docs/screenshots/drums-ch03-pending.svg)

**Piano — keyboard diagrams with the keys to press highlighted** (cropped to the diagrams; from a free account, since step 2 is account-tier)

![Piano keyboard diagrams with highlighted keys](docs/screenshots/piano.svg)

**Guitar — chord-grip diagrams (step 1 is public; later steps are locked)**

![Guitar chord grip diagrams in step 1](docs/screenshots/guitar.svg)

**Bass — fret-number tab (step 1 is public)**

![Bass tab with fret numbers on a four-line staff](docs/screenshots/bass.svg)

**Public lesson (drums 1.1)**

![Public drums lesson 1.1, readable without an account](docs/screenshots/drums-1.1-public.svg)

**Account-tier sign-up prompt (drums 1.3)**

![Drums lesson 1.3 showing the free sign-up prompt](docs/screenshots/drums-1.3-signup-prompt.svg)

**Paid-tier lock (drums 1.5)**

![Drums lesson 1.5 locked, with the title still visible](docs/screenshots/drums-1.5-paid-lock.svg)

## Features

- Lessons for drums, guitar, piano, and bass, shown equally, with a Thai-first UI
- Diagrams drawn as SVG: piano keyboards with highlighted keys, guitar chord grips, and bass fret-number tabs
- Free username sign-up and login (no email address required)
- Access checks per unit, not only per instrument
- Grants that can cover all instruments, one instrument, or a pack, and can expire
- A light username watermark on paid content (a deterrent only; not DRM)
- A Stripe test-mode checkout stub in the codebase; on the live site checkout is turned off and does not take payment

## Architecture

The deployed site is a static frontend plus one Vercel serverless function.

- `vercel.json` rewrites `/api/<route>` to `/api/m101?route=<route>`, so routing lives in a single function, [`src/api/m101.js`](src/api/m101.js).
- Passwords are hashed with **scrypt**. The login path uses a dummy hash for unknown usernames so timing does not reveal whether an account exists.
- The session is an **HMAC-SHA256–signed** cookie named `m101_session`. It is HttpOnly, SameSite=Lax, lasts 7 days, and is marked Secure outside local development.
- User records are stored in a **private Vercel Blob** store as `users/<username>.json`. The store token comes from the environment, not from this repository.
- Lesson text is **AES-256-GCM encrypted at build time** by [`src/build.cjs`](src/build.cjs). The encrypted module is loaded only by the server. Public JavaScript bundles do not contain lesson bodies. `GET /api/content` decrypts the module with a server-side key and returns only the units the caller is allowed to read.
- The same API applies the three-tier rules and any per-user grants (including expiry) before it sends a unit.
- Paid lesson views can show a faint watermark with the signed-in username.
- A Stripe test-mode stub exists for later work. It does not call Stripe and does not hold Stripe keys. On production, or whenever the checkout mode is not explicitly set to the stub, checkout responds with HTTP 503.

The frontend session bootstrap is in [`src/m101-auth.js`](src/m101-auth.js). Member pages (`/join`, `/register`, `/login`, `/account`) are in [`src/m101-pages.js`](src/m101-pages.js).

## What's in this repository

Included:

- `src/api/m101.js` — the serverless API (auth, sessions, content gating, disabled checkout)
- `src/m101-auth.js` — client session bootstrap and lock/sign-up prompts
- `src/m101-pages.js` — landing, register, login, and account pages
- `src/build.cjs` — build step that strips lesson bodies from public bundles and writes the encrypted content module
- `src/vercel.json` — Vercel rewrites, redirects, and headers used by the live site
- `docs/screenshots/` — screenshots of the live site

Deliberately omitted:

- Lesson source and lesson bodies, including `api/_m101_content.js` and the original `src/*.r9.*` files that the build reads
- Config that lists every unit's tier and placeholder prices
- Secrets: content keys, session secrets, Blob tokens, `.env` files, and test-account files
- The end-to-end test script, which asserts against lesson wording
- User data

Because those files are omitted, `build.cjs` will not run as-is from this repository. That is intentional.

## Tech stack

- Static hosting on Vercel (HTML, CSS, and JavaScript, including a prebuilt lesson UI)
- One Node.js serverless function
- Private Vercel Blob for user records
- `scrypt`, HMAC-SHA256, and AES-256-GCM from Node's `crypto` module

## Status

Pre-launch. The site is publicly reachable so the access model can be tried. Pricing is on hold until the lesson content is final. A launch is planned for early 2027.

## License

All rights reserved. Music 101 is a commercial product and is not released under an open-source license. See [LICENSE](LICENSE).
