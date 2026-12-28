# Rotaract Club of TCET (RCTCET) — Complete Website, Backend, Chatbot & SIEM Documentation

Official platform repository for the **Rotaract Club of TCET** (`https://www.rc.tcetmumbai.in/`).
Built by Founding Developers **Mihir Sonawane** and **Fuzail Khan**.

---

## 1. Architecture & Live Services

| Component | Folder | Purpose | Hosting / Platform |
|---|---|---|---|
| **Frontend** | [`WEB2025-26/`](./WEB2025-26) | Public site, Member Portal (`/member`), Admin Desk (`/admin/*`) | cPanel (`https://www.rc.tcetmumbai.in/`) & Vercel (`https://rctcet.vercel.app/`) |
| **Backend API** | [`RctcetBackend/`](./RctcetBackend) | Auth/RBAC, Events, Attendance, HRD, SAA Fines, POAs, Reports, Calendar, Budget, Contact Us, Security Telemetry | Render (`https://rctcetbackend-b9r4.onrender.com`) |
| **AI Chatbot** | [`RotoBot/`](./RotoBot) | RAG-powered club assistant (Gemini + Upstash Vector + live events wake-up) | Render (`https://rotobot.onrender.com`) |
| **Blue-Team SIEM** | [`siem/`](./siem/README.md) | Dedicated Wazuh 4.9.2 SIEM (`rc.tcetmumbai.in` agent, MITRE ATT&CK rules, honeypot & brute-force detection, FIM, SCA) | Local Docker Desktop + Render read-only sync |
| **Database & Auth** | — | Users, roles, events, attendance, fines, budgets, POAs, reports, calendars, sync outbox, audit logs | Firebase (Firestore + Firebase Authentication) |
| **Email Delivery** | — | Member Activation OTP & SAA Fine notices/receipts (HTTPS port 443) | Brevo (`BREVO_API_KEY`) |
| **Google Sheets Sync** | [`RctcetBackend/apps-script/`](./RctcetBackend/apps-script) | Dual-sync for Events/Registrations, Attendance, and Approved Membership Roster | Google Apps Script (`/exec` Web Apps) |
| **Media Storage** | — | Membership photos & club uploads | Cloudinary (unsigned frontend upload preset) |

---

## 2. Folder Map

```text
Rotaract website/
├── WEB2025-26/                 # React 18 + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── pages/              # Public pages, Member Portal, and Admin Desk
│   │   ├── components/         # Navbar, Footer, Hero, RotoBot widget, etc.
│   │   ├── context/            # Auth & RBAC permission context
│   │   └── App.jsx             # Route definitions & permission guards
│   ├── public/                 # Static assets & cPanel SPA .htaccess
│   ├── dist.zip                # Production build archive for cPanel upload
│   └── .env.example            # Frontend env template (VITE_* public values only)
│
├── RctcetBackend/              # Node 22 + Express 5 + Firebase Admin API
│   ├── server.js               # Main API server, Helmet, CORS, rate limits, routes
│   ├── SRC/
│   │   ├── authMiddleware.js   # Firebase ID token verification (checkRevoked=true) & RBAC
│   │   ├── securityAudit.js    # Top-level SIEM telemetry, honeypot, probe detector, IP resolver
│   │   ├── memberIdentity.js   # Member roster sync, OTP activation, profile linking
│   │   ├── Events.js           # Event CRUD & dual-sync
│   │   ├── Registrations.js    # Public & member event registration
│   │   ├── HRD.js              # HRD attendance aggregation & visibility filtering
│   │   ├── SaaFine.js          # Sergeant-at-Arms fines & payment receipts
│   │   ├── Roles.js            # Club position & role assignment
│   │   ├── syncOutbox.js       # Durable Firestore outbox + retry logic for Sheets
│   │   ├── appsScriptClient.js # HMAC-SHA256 request signing & nonce replay protection
│   │   ├── mailer.js           # Brevo HTTPS / SMTP email sender
│   │   ├── validation.js       # Strict Zod request schemas
│   │   └── cache.js            # In-memory response caching + manual flush
│   ├── apps-script/            # SecurityAuth.gs & Apps Script deployment guide
│   ├── tests/                  # Node test suites (security, RBAC, data integrity, SIEM)
│   └── .env.example            # Backend env template
│
├── RotoBot/                    # Express 5 + LangChain + Gemini + Upstash Vector AI bot
│   ├── routes/                 # /chat, /activate (cold-start wake-up), /upload
│   ├── middleware/             # Daily IP rate limiter
│   └── scripts/                # Knowledge base indexing scripts
│
├── siem/                       # Portable 1-click Wazuh SIEM bundle (see siem/README.md)
│   ├── wazuh/                  # Docker Compose + rc.tcetmumbai.in agent + RCTCET SCA policy
│   ├── install-siem.ps1        # 1-click Windows installer for handover
│   ├── local_rules.xml         # RCTCET JSON & MITRE ATT&CK correlation rules
│   └── rctcet-soc-dashboard.ndjson
│
├── sync-wazuh.ps1              # Cursor-paginated, deduplicated log sync script
└── README.md                   # This complete guide
```

---

## 3. All Website Routes & Features

### Public Routes
| Route | Page | What It Does |
|---|---|---|
| `/` | Home | Hero, club overview, upcoming highlights, RotoBot widget |
| `/about` | About | Club mission, Rotaract district/parent club info |
| `/avenue` | Avenues | Showcase of club service avenues |
| `/projects` | Projects | Past & ongoing club projects |
| `/achievement` | Achievements | Awards & recognitions |
| `/meet-the-team` | Meet The Team | Council, BOD, and Core team directory |
| `/events` | Upcoming Events | Active public events loaded from backend |
| `/event/:eventId` | Event Registration | Event details + public & 1-click member registration |
| `/join` | Membership Form | Club membership application (photo uploaded to Cloudinary, dual-synced to Sheets + Firestore) |
| `/feedback` | Feedback | Public event/club feedback submission (`POST /addFeedBack`) |
| `/saa-fine` | SAA Fine Table | SAA fine portal (requires `saa:fines:read` permission) |

### Member Portal (`/member`)
- Protected by `requireActiveMember` (user must exist in the approved membership roster with `membershipStatus === "ACTIVE"` and a linked `memberId`).
- **Activation flow**: Member requests a 6-digit OTP (`POST /api/auth/member/request-otp`), receives it via Brevo email, verifies OTP + links their Google/Firebase account (`POST /api/auth/member/activate`).
- Features: Personal attendance tracker (respecting HRD visibility toggle), member dashboard, and roster lookup.

### Admin Desk (`/admin/*`)
| Route | Required Permission | Purpose |
|---|---|---|
| `/admin/login` (`/login`) | Public | Google Sign-In / email authentication |
| `/admin/dashboard` | `events:manage` | Manage all events (create, edit, toggle active/inactive, delete, view counts) |
| `/admin/create-event` | `events:manage` | Create a new club event |
| `/admin/edit-event/:eventId` | `events:manage` | Edit an existing event |
| `/admin/attendance` | `attendance:write` | Log event attendance (idempotent Firestore transaction + Sheets outbox sync) |
| `/admin/hrd-dashboard` (`/admin/attendance-log`) | Authenticated + backend RBAC | Member attendance logs & HRD visibility management |
| `/admin/saa-fine` | `saa:fines:read` | View/issue/update/mark-paid/delete SAA fines (triggers receipt emails) |
| `/admin/roles` | `roles:manage` | Assign positions, extra/revoked permissions, and `assignedAvenues` |
| `/admin/poa-reports` | Authenticated | Plan of Action (POA) & event reporting workspace (scoped by avenue/role) |
| `/admin/calendar` | Authenticated | Core & BOD event calendars |
| `/admin/budget` | `finance:read` | Club budget & finance ledger |
| `/admin/messages` | `contact:read` | View Contact Us form submissions |
| `/admin/system` | `system:diagnostics:read` | App health, cache stats, manual **Flush Cache**, outbox sync retry |
| `/admin/change-password` | Authenticated | Account password management |

---

## 4. Roles, Permissions & RBAC Management

Permissions are enforced **server-side** in [`RctcetBackend/SRC/authMiddleware.js`](./RctcetBackend/SRC/authMiddleware.js) and mirrored in the frontend UI:

- **`PRESIDENT` (`MASTER_ADMIN`)**: Has wildcard `["*"]` permission — full control over every admin module, role assignments, per-user permission overrides, and avenue scoping.
- **All Other Positions** (`SECRETARY`, `JOINT_SECRETARY`, `VICE_PRESIDENT`, `TECH_LEAD`, `SAA`, `CPF`, `CP_HRD`, `CPP`, `PR_HEAD`, `AVENUE_DIRECTOR`, `CORE`, `GBM`, `MEMBER`):
  - Start with **zero** hardcoded admin permissions (`members:read:self` only).
  - The President grants or revokes specific permissions (`events:manage`, `attendance:write`, `hrd:read`, `saa:fines:read`, `saa:fines:write`, `finance:read`, `finance:write`, `poa:read`, `poa:write`, `reports:read`, `reports:write`, `calendar:*`, `contact:read`, `system:diagnostics:read`, `cache:manage`, etc.) and `assignedAvenues` visually in **`/admin/roles`**.
  - Changes take effect cleanly and are logged as `ROLE_CHANGE` / `PERMISSIONS_CHANGE` with before/after diffs in `security_audit_logs`.
- **Client Firestore Security**: `firestore.rules` locks direct client-side Firestore access (`allow read, write: if false;`) — **all reads and writes go exclusively through `RctcetBackend`**, which verifies revoked tokens (`checkRevoked = true`) and Zod schemas.

---

## 5. Local Development Setup

> Requires **Node.js 22.x** (matching `package.json` `engines`).

### A. Backend (`RctcetBackend`)
```powershell
cd "RctcetBackend"
cp .env.example .env
# Fill in FIREBASE_*, CORS_ORIGINS, APPS_SCRIPT_*, BREVO_API_KEY, EMAIL_USER, WAZUH_SYNC_KEY
npm install
npm run dev   # starts on http://localhost:3000
```
Run backend tests:
```powershell
node --test tests/siem.telemetry.test.js
```

### B. Frontend (`WEB2025-26`)
```powershell
cd "WEB2025-26"
cp .env.example .env.local
# Set VITE_API_BASE_URL=http://localhost:3000 (or Render URL)
# Set VITE_CHATBOT_API_URL=http://localhost:5000 (or Render URL)
# Set public VITE_FIREBASE_* and VITE_CLOUDINARY_* variables
npm install
npm run dev
```

### C. Chatbot (`RotoBot`)
```powershell
cd "RotoBot"
npm install
# Configure .env: PORT, CORS_ORIGIN, GEMINI_API_KEY, OPENAI_API_KEY (if used), UPSTASH_VECTOR_REST_URL, UPSTASH_VECTOR_REST_TOKEN
npm run dev
```
To re-index club knowledge into Upstash Vector after major content updates:
```powershell
npm run build:kb
```

---

## 6. Google Sheets & Apps Script Dual-Sync

All 3 Google Apps Script Web Apps (**Events/Registrations**, **Attendance**, **Membership**) use [`RctcetBackend/apps-script/SecurityAuth.gs`](./RctcetBackend/apps-script/SecurityAuth.gs):
- Every request is signed with **HMAC-SHA256** (`APPS_SCRIPT_HMAC_SECRET`) over `${timestamp}:${nonce}:${canonicalPayload}`, verified with script-specific secrets (`APPS_SCRIPT_ADMIN_KEY`, `APPS_SCRIPT_ATTENDANCE_SECRET`, `APPS_SCRIPT_MEMBERSHIP_SECRET`).
- Nonces prevent replay attacks; deterministic `_operationId` guarantees idempotent retries from Firestore's `sync_outbox`.
- Inbound membership roster sync hits `POST /api/internal/members/sync` from an Apps Script trigger so newly approved members immediately gain Member Portal OTP eligibility (and unapproved/alumni rows have access revoked).
- Full deployment snippet & Script Properties table: see [`RctcetBackend/apps-script/README.md`](./RctcetBackend/apps-script/README.md).

---

## 7. Media & Assets (Cloudinary)

Membership photos and uploads use **unsigned browser uploads** to Cloudinary:
- Controlled by two public Vite variables in `WEB2025-26/.env` (and Vercel project env):
  - `VITE_CLOUDINARY_CLOUD_NAME`
  - `VITE_CLOUDINARY_UPLOAD_PRESET`
- Backend env `CLOUDINARY_CLOUD_NAMES` should include the active cloud name(s) so image URL validation allows them.
- **How to switch Cloudinary accounts next year**:
  1. In the new Cloudinary dashboard: **Settings → Upload → Upload Presets → Add Upload Preset**.
  2. Set **Signing Mode** to **`Unsigned`**.
  3. Update `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` in `WEB2025-26/.env`, Vercel env, and rebuild `dist.zip`.
  4. Add the new cloud name to `CLOUDINARY_CLOUD_NAMES` in Render (`RctcetBackend`).

---

## 8. Building & Deploying Updates

### Frontend → cPanel (`https://www.rc.tcetmumbai.in/`)
Always build with **production Render URLs** so the browser never calls `localhost`:
```powershell
cd "WEB2025-26"
$env:VITE_API_BASE_URL="https://rctcetbackend-b9r4.onrender.com"
$env:VITE_CHATBOT_API_URL="https://rotobot.onrender.com"
npm run build
Compress-Archive -Path "dist\*" -DestinationPath "dist.zip" -Force
```
1. Log into cPanel → **File Manager** → `public_html`.
2. Backup or clear old `assets/` if needed, upload `dist.zip`, and **Extract**.
3. Verify `.htaccess` (hidden file — enable **Show Hidden Files (dotfiles)** in cPanel Settings) is present so React Router subpaths like `/events` or `/admin/dashboard` don't 404 on refresh.

### Frontend → Vercel (`https://rctcet.vercel.app/`)
- **Branches**:
  - `main`: Standard production theme + all admin/security features.
  - `feature/phoenix-hero` (or secondary branch): Preserved Phoenix Hero 2K animation + latest features.
- Configure `VITE_*` environment variables in **Vercel → Project Settings → Environment Variables** (you can connect separate Vercel projects/branches if you want one preview URL per theme).

### Backend & RotoBot → Render
- Push commits to `main` on `RCTCET/RctcetBackend` (or `RotoBot`) → Render auto-deploys.
- Always update secrets in **Render → Environment** (never commit `.env` files).

---

## 9. Annual Team Handover Checklist ("What to Change Next Year")

Follow this checklist every Rotaract year when transitioning to the incoming Board:

### Accounts & Secrets to Rotate
1. **GitHub Access**: Add new Tech Lead / Web Team and remove outgoing collaborators (or transfer fork/org access) on Frontend, `RctcetBackend`, and `RotoBot`.
2. **Firebase / Google Cloud**:
   - In **Firebase Console → Project Settings → Service Accounts**, generate a **new private key**, paste `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` into Render (`RctcetBackend`), then **delete the old key** in Google Cloud IAM.
   - Verify **Firestore Rules** remain locked (`allow read, write: if false;`) and **Google OAuth Authorized JavaScript Origins** include `https://www.rc.tcetmumbai.in` (plus Vercel preview domain if used).
3. **President Role Handover**:
   - Have the incoming President sign in once on `/admin/login` (creates their `users/{uid}` doc).
   - The outgoing President opens **`/admin/roles`**, promotes the new President to `PRESIDENT` (`MASTER_ADMIN`), assigns new BOD/Core permissions & `assignedAvenues`, then demotes outgoing admins.
4. **Google Sheets & Apps Script**:
   - Make/share the new year's spreadsheets (`Events`, `Attendance`, `Membership`), remove old editors, rotate `APPS_SCRIPT_HMAC_SECRET`, `APPS_SCRIPT_ADMIN_KEY`, `APPS_SCRIPT_ATTENDANCE_SECRET`, `APPS_SCRIPT_MEMBERSHIP_SECRET` in **Apps Script → Project Settings → Script Properties**, deploy new Web App versions, and update the `/exec` URLs + secrets in Render.
5. **Brevo (Email)**: Rotate `BREVO_API_KEY` (and update `EMAIL_USER` if club mailer changes) in Render.
6. **Cloudinary**: Create an unsigned upload preset on the new club account (see Section 7).
7. **RotoBot**: Rotate `GEMINI_API_KEY` / `OPENAI_API_KEY` / `UPSTASH_VECTOR_REST_TOKEN` in Render and re-run `npm run build:kb` after updating club info/PDFs.
8. **SIEM Sync Key**: Generate a new read-only `WAZUH_SYNC_KEY` (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`), update it in Render (`RctcetBackend`), and give *only that key* to the new Blue-Team / Tech Lead for [`.\siem\install-siem.ps1`](./siem/install-siem.ps1).
9. **cPanel, Render & Domain**: Change cPanel password, update Render team members, and verify SSL certificate auto-renewal.

### Club Content to Update Each Year
- **Rotaract Year & Team**: Update council/BOD/Core member data (`WEB2025-26/src/`) and `RCTCET_Knowledge_Base.pdf` + `RotoBot` KB.
- **Events & Membership Sheet**: Archive old year's rows or point Apps Script triggers to the new year's sheets; run a clean roster sync to deactivate alumni from `/member`.

---

## 10. Security & Blue-Team SIEM (`siem/`)

Every request to `RctcetBackend` passes through [`SRC/securityAudit.js`](./RctcetBackend/SRC/securityAudit.js) mounted at the top of [`server.js`](./RctcetBackend/server.js):
- **Hardened Middleware**: Helmet CSP/HSTS/Frameguard, strict CORS allowlist, 64KB body cap, multi-tier `express-rate-limit` (global, sensitive API, public write, OTP, Wazuh), Zod schema validation, and anti-spoofing proxy IP resolution (`resolveClientIp`).
- **Automated Telemetry**: Captures honeypot traps (21 normalized paths like `/wp-login.php`, `/.env`, `/.git/config`, `/phpmyadmin`, `/api/admin/export-db`), SQLi/XSS/traversal probes (`PROBE_SUSPICIOUS`), `401`/`403`/`429`/`5xx`, invalid tokens/OTPs/HMACs, CORS rejections, before/after RBAC diffs, and log-flood throttling (`LOG_FLOOD_SUPPRESSED`) to protect Firestore free-tier quotas.
- **Local Wazuh SOC Stack**: Full setup, MITRE ATT&CK rules (`100100`–`100123`), 10-check RCTCET SCA baseline, FIM, 5-minute scheduler, and 1-click installer documented in **[`siem/README.md`](./siem/README.md)**.

---

## 11. Troubleshooting Quick Reference

- **Website calls `http://localhost:3000` or throws `Failed to fetch`**: `dist.zip` was built without `VITE_API_BASE_URL` set, or `CORS_ORIGINS` on Render doesn't include your exact origin (`https://www.rc.tcetmumbai.in`). Rebuild with env vars set and check Render env.
- **Refreshing `/events` or `/admin/dashboard` on cPanel gives 404**: `.htaccess` is missing from `public_html` — enable *Show Hidden Files* in cPanel and re-extract `dist.zip`.
- **OTP / Fine emails fail with `ETIMEDOUT`**: Render blocks outbound SMTP ports (`465`/`587`). Make sure `BREVO_API_KEY` is set in Render so `mailer.js` sends over HTTPS (`443`).
- **Attendance logs don't appear in HRD for one member**: Check extra spaces or email mismatch between Attendance logs and the synced `members` sheet (name matching normalizes whitespace via `.replace(/\s+/g, " ").trim()`, and `memberId` linking handles email edits).
- **Changes made directly in Sheets/Firestore aren't visible yet**: Log in as Admin with cache permission and click **Flush Cache** in **`/admin/system`**.
- **Wazuh SIEM shows stale sync (`check-wazuh-health.ps1`)**: Ensure Docker Desktop is running, confirm `WAZUH_SYNC_KEY` matches Render, and run `.\sync-wazuh.ps1`.
