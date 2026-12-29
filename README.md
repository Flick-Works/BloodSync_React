<p align="center">
  <img src="./assets/hero-banner.svg" alt="BloodSync React + Supabase Banner" width="100%" />
</p>

<div align="center">

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2563eb?style=for-the-badge&logo=github)](https://vansh-patel31.github.io/BloodSync_React/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Security Hardened](https://img.shields.io/badge/Security-RLS%20%2B%20RPC%20V5-16a34a?style=for-the-badge&logo=shield&logoColor=white)](#-security-architecture)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f172a?style=for-the-badge)](./LICENSE)

**A modern, 100% free, open-source platform connecting blood donors, hospitals, and blood banks in real time.**

[Live Demo](https://vansh-patel31.github.io/BloodSync_React/) •
[Features](#-features) •
[Architecture](#-system-architecture) •
[Compatibility](#-blood-compatibility-matrix) •
[Security](#-security-architecture) •
[Database Setup](#-database-migration-order) •
[Local Setup](#-local-setup) •
[PHP Version](#-php--mysql-version)

</div>

---

## 🌟 Overview

**BloodSync (React + Supabase)** is a complete frontend + PostgreSQL cloud rewrite of the original PHP/MySQL BloodSync project. Designed to run at **\$0 cost** using **GitHub Pages**, **Supabase Free Tier**, and **OpenStreetMap**, it gives donors, hospitals, and blood banks a responsive, security-hardened workspace with zero server setup.

### Highlights
- **100% Free Forever Stack** — No paid APIs, no credit card required, no backend server to host.
- **Role-Based Portals** — Dedicated workspaces for **Donors**, **Hospitals**, and **Blood Banks**.
- **Defense-in-Depth PostgreSQL Security** — Strict Row Level Security (RLS), role-escalation triggers, atomic `FOR UPDATE` RPCs, and explicit permission revokes.
- **Formal Printable Certificates** — Crimson-and-gold A4 certificates with Blood Bank name, circular official stamp, and scannable **QR verification**.
- **Real-Time Dispatch** — Supabase Realtime WebSocket sync + repeating **Web Audio API siren** exclusively inside the Blood Bank portal for urgent pending requests.

---

## 🏗 System Architecture

<p align="center">
  <img src="./assets/architecture.svg" alt="BloodSync System Architecture" width="100%" />
</p>

---

## ✨ Features

### 👤 Donor / Recipient Portal (`/#/user`)
- Submit **blood requests** (with live ABO/Rh compatible donor type preview & urgent flag).
- Schedule **blood donations** at registered centers (age `18–75` validation).
- Track live request and donation status inside **Activity** and **Alerts**.
- View, print, or save as PDF a **formal A4 Donation Certificate** once verified.
- Confirm receipt of fulfilled blood requests via the restricted **`mark_request_received()`** RPC.

### 🏥 Hospital Portal (`/#/hospital`)
- Dedicated request-focused hub (hospitals cannot donate; only request and receive).
- Flag critical orders as **Urgent** to trigger priority sorting and audio alerts at the Blood Bank.
- Acknowledge delivery (`completed → received`) and open **WhatsApp** status messages with one click.

### 🩸 Blood Bank Portal (`/#/bank`)
- **4×2 Inventory Grid** with visual health bars (`Healthy`, `Moderate`, `Low`).
- **Safe Draft Editing** — adjustments stage pending badges (`+1`, `-2`) and only persist when you click **Save changes** (with full `inventory_logs` audit trail via `update_center_inventory()`).
- **Atomic Request Fulfillment** — `fulfill_blood_request()` verifies approval, locks rows (`FOR UPDATE`), deducts stock, updates status, and logs changes inside a single transaction.
- **Two-Stage Donation Verification** — `verify_donation()` verifies pending pledges, increments stock atomically, and unlocks the donor's printable certificate.
- **Emergency Audio Siren** — repeating browser Web Audio API siren plays **only** inside the Blood Bank portal while urgent pending requests exist, stopping automatically on approval.
- **Sanitized CSV Export** — formula-injection protected report download for Excel/Google Sheets.

### 🌐 Public Pages
- **Landing Page (`/#/`)** — Full-bleed custom hero background, 3D scroll parallax & reveal animations, custom **searchable city dropdown**, ABO/Rh compatibility modal, and Terms & Conditions link.
- **Centers Directory (`/#/centers`)** — Search by name/city/blood type/role, **List / Map toggle** (`Leaflet` + `OpenStreetMap`), **Haversine GPS sorting**, stock grid, Call & Google Maps Directions.
- **Certificate Verification (`/#/verify`)** — Public lookup by Certificate ID (`BS-...`) or numeric ID, backed by minimal non-sensitive columns.
- **Terms & Conditions (`/#/terms`)** — Clear usage, privacy, and contact details.

---

## 🧬 Blood Compatibility Matrix

| Recipient | Compatible Donor Groups | Role |
|:---:|:---|:---:|
| **O-** | `O-` | Universal Red Cell Donor |
| **O+** | `O+`, `O-` | — |
| **A-** | `A-`, `O-` | — |
| **A+** | `A+`, `A-`, `O+`, `O-` | — |
| **B-** | `B-`, `O-` | — |
| **B+** | `B+`, `B-`, `O+`, `O-` | — |
| **AB-** | `AB-`, `A-`, `B-`, `O-` | — |
| **AB+** | `AB+`, `AB-`, `A+`, `A-`, `B+`, `B-`, `O+`, `O-` | Universal Red Cell Recipient |

---

## 🛡 Security Architecture

<p align="center">
  <img src="./assets/security-flow.svg" alt="BloodSync Security Flow" width="100%" />
</p>

### Hardened RPC Functions (`SECURITY DEFINER`, fixed `search_path = public`)

| RPC Function | Who Can Execute | Purpose |
|---|---|---|
| `fulfill_blood_request(bigint)` | Approved `bank` / `hospital` (assigned center only) | Atomic `pending → completed`, `FOR UPDATE` stock deduct, audit log |
| `mark_request_received(bigint)` | Original requester (`user_id = auth.uid()`) | Strictly `completed → received` only |
| `verify_donation(bigint)` | Approved `bank` / `hospital` (assigned center only) | Atomic `pending → completed`, stock increment, audit log |
| `update_center_inventory(text, integer)` | Approved `bank` / `hospital` | Validates blood group & `>= 0` units, logs adjustment |
| `approve_center_application(uuid, text)` | `admin` only | Promotes pending applicant to `hospital` or `bank` |
| `reject_center_application(uuid)` | `admin` only | Marks center application `rejected` |

### Additional Safeguards
- **Strict `.gitignore`:** `.env`, keys, certs, and `service_role*` files are never committed.
- **No Secret Keys in Frontend:** Only the public `publishable` / `anon` key is referenced via `import.meta.env`.
- **Fail-Closed Route Guards (`ProtectedRoute.jsx`):** Denies role routes if `profile` fails to load.
- **Minimal Public View (`public_centers_view`):** Exposes only approved center directory fields — no `email`, `phone`, `date_of_birth`, or private data.
- **XSS & Injection Protection:** `escapeHtml()` on Leaflet popups, input sanitization, CSV formula-injection guard, and client-side rate limiting on auth forms (complementing Supabase Auth's server-side rate limits).
- **Zero Dependency Vulnerabilities:** `npm audit --omit=dev` → `0 vulnerabilities`.

---

## 🗄 Database Migration Order

Run these SQL scripts inside **Supabase Dashboard → SQL Editor** in order:

1. [`supabase/schema.sql`](./supabase/schema.sql) — Core tables, triggers, RLS, Realtime, initial RPC.
2. [`supabase/security_hardening_v4.sql`](./supabase/security_hardening_v4.sql) — Verification workflow, admin RPCs, inventory RPC, hardened request RPCs, `public_centers_view`.
3. [`supabase/security_hardening_v5.sql`](./supabase/security_hardening_v5.sql) — `verify_donation()` RPC, `handle_new_user()` execute revoke, read-only `centers` table.
4. *(Optional)* [`supabase/seed_centers.sql`](./supabase/seed_centers.sql) — Sample public directory data.
5. *(Optional)* [`supabase/cleanup_for_launch.sql`](./supabase/cleanup_for_launch.sql) — Clears test records while keeping user profiles and 4 demo centers.

To promote your first **admin** account manually:
```sql
update public.profiles
set role = 'admin', requested_role = null, verification_status = 'not_applicable'
where id = 'YOUR_AUTH_USER_UUID';
```

---

## 📁 Project Structure

```text
BloodSync_React/
├── assets/                       # Custom SVG banner, architecture & security diagrams
├── public/
│   └── hero-bg.jpg               # Full-bleed landing page hero background
├── supabase/
│   ├── schema.sql                # Base PostgreSQL schema + RLS + Realtime
│   ├── security_hardening.sql    # Historical V3 patch
│   ├── security_hardening_v4.sql # Approval workflow + inventory/request RPC hardening
│   ├── security_hardening_v5.sql # verify_donation RPC + trigger revoke + centers lock
│   ├── seed_centers.sql          # Optional demo centers seed
│   └── cleanup_for_launch.sql    # Launch cleanup script
├── src/
│   ├── components/               # Footer, LeafletMap, ProtectedRoute, SearchableCitySelect, Skeleton
│   ├── contexts/                 # AuthContext (Supabase session + profile)
│   ├── data/                     # Clean 4-center fallback seed dataset
│   ├── lib/                      # supabase.js, bloodLogic.js, security.js
│   ├── pages/                    # Home, Centers, Login, Register, Forgot/ResetPassword,
│   │                             # Dashboard, Certificate, VerifyCertificate, RequestDetails, Terms
│   └── styles/                   # Modern hospital UI + print styles
├── .github/workflows/deploy.yml  # Auto-deploy to GitHub Pages
├── .env.example                  # Environment variable template
├── .gitignore                    # Strict secret exclusion rules
├── LICENSE                       # MIT License
└── README.md
```

---

## ⚡ Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/Vansh-Patel31/BloodSync_React.git
cd BloodSync_React

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (public publishable key ONLY!)

# 4. Run SQL migrations in Supabase (see Migration Order above)

# 5. Start dev server
npm run dev
```

### GitHub Pages Deployment
1. Go to **Settings → Secrets and variables → Actions** and add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Run the **Deploy to GitHub Pages** workflow from the **Actions** tab.

---

## 🔑 Demo Credentials

After creating these test accounts in your Supabase project (and promoting `bank`/`hospital` via admin approval), all three portals share password **`admin123`**:

| Role | Email | Password |
|:---:|---|:---:|
| Blood Bank | `bank@bloodsync.com` | `admin123` |
| Hospital | `hospital@bloodsync.com` | `admin123` |
| Donor / User | `user@bloodsync.com` | `admin123` |

---

## 🐘 PHP + MySQL Version

Prefer the classic **PHP + MySQL (XAMPP)** edition? Check out the original repository:
- **Repository:** [Vansh-Patel31/Vansh_BloodSync](https://github.com/Vansh-Patel31/Vansh_BloodSync)

---

## 👤 Author

**Vansh**
- GitHub: [@Vansh-Patel31](https://github.com/Vansh-Patel31)
- Instagram: [@vansh._.patel31](https://instagram.com/vansh._.patel31)

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
