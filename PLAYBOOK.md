# Rotaract Club of TCET — Website & Backend Operations Playbook

## 1. Architecture & Live Services
| Service | Purpose | Hosting / Repo |
|---|---|---|
| **Frontend (`WEB2025-26`)** | Public site, Member Portal (`/member`), Admin Desk (`/admin/*`) | cPanel (`rc.tcetmumbai.in`) & Vercel (`rctcet.vercel.app`) |
| **Backend (`RctcetBackend`)** | Auth/RBAC, Events, Attendance, SAA Fines, BOD Hub, Budget, SIEM | Render (`https://rctcetbackend-b9r4.onrender.com`) |
| **Chatbot (`RotoBot`)** | AI assistant with live events context | Render (`https://rotobot.onrender.com`) |
| **Database & Auth** | Users, roles, POAs, reports, calendars, budgets, certificates, audit logs | Firebase (Firestore + Firebase Auth) |
| **Transactional Email** | Member Activation OTP & SAA Fine notices (over HTTPS port 443) | Brevo (`BREVO_API_KEY` + verified `EMAIL_USER`) |
| **Google Sheets Sync** | Attendance & Membership sync | Google Apps Script (`/exec` URLs in Render) |

---

## 2. Git Branches
- **`main`**: Production website (original hero + all admin, RBAC, BOD Hub, Calendar, Budget, SAA, Certificates, and security features).
- **`feature/phoenix-hero`**: Preserved Phoenix Hero + 2K scroll animation with all latest admin/security updates for future Presidents/Secretaries.

---

## 3. Roles & Strict RBAC
- **`PRESIDENT`** (`["*"]`): Full access to all modules, **Role Manager**, permission toggles, and **Assigned Avenues**.
- **All Other Positions** (`SECRETARY`, `JOINT_SECRETARY`, `VICE_PRESIDENT`, `TECH_LEAD`, `CPP`, `SAA`, `CPF`, `CP_HRD`, `PR_HEAD`, `AVENUE_DIRECTOR`, `CORE`, `GBM`, `MEMBER`):
  - Start with **zero** hardcoded admin permissions.
  - The President grants/revokes every permission and avenue visually in **Admin → Roles**.
- **`TECHNICAL_CUSTODIAN`** (`/admin/technical/inside`): Hidden backup & SIEM/NIST/OWASP posture dashboard (protected by Google OAuth `tr1.` recovery).

---

## 4. Deploying Updates
### Frontend to cPanel (`rc.tcetmumbai.in`)
1. Build with production Render URLs:
   ```powershell
   cd "d:\Projects\Rotaract website\WEB2025-26"
   $env:VITE_API_BASE_URL="https://rctcetbackend-b9r4.onrender.com"
   $env:VITE_CHATBOT_API_URL="https://rotobot.onrender.com"
   npm run build
   Compress-Archive -Path "dist\*" -DestinationPath "dist.zip" -Force
   ```
2. Upload `dist.zip` to cPanel `public_html` and extract (ensure **Show Hidden Files** is enabled so `.htaccess` is included).

### Backend (`RctcetBackend`)
- Push to `main` on `RCTCET/RctcetBackend` → Render auto-deploys.

---

## 5. Key Rotation & Security Checklist (Annual Handover)
1. **GitHub**: Update collaborators on `WEB2026-27`, `RctcetBackend`, `RotoBot`.
2. **Firebase Service Account**: Generate new private key → update `FIREBASE_PRIVATE_KEY` in Render → **delete old key** in Google Cloud Console → IAM & Admin → Service Accounts → Keys.
3. **Brevo**: Rotate `BREVO_API_KEY` in Brevo → update in Render.
4. **Apps Script**: Remove old collaborators → rotate secrets → Deploy new version → update in Render.
5. **RotoBot**: Rotate `GEMINI_API_KEY` / `OPENAI_API_KEY` / `UPSTASH_VECTOR_REST_TOKEN` in Render.
6. **cPanel & Cloudinary**: Change passwords and rotate Cloudinary API Secret.

---

## 6. Quick Troubleshooting
- **`Failed to fetch` / `localhost:3000` in Network tab**: Rebuild `dist.zip` with `$env:VITE_API_BASE_URL` set to Render, or check `CORS_ORIGINS` on Render.
- **Emails timing out (`ETIMEDOUT`)**: Ensure `BREVO_API_KEY` is set on Render (Render free tier blocks SMTP ports 465/587).
- **Stale data after manual DB/Sheet edit**: Click **Flush Cache** in **Admin → System**.
