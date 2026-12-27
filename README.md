<div align="center">

# 🩸 BloodSync (React + Supabase)

### *Real-Time Blood Donation, Hospital Dispatch & Inventory Coordination Platform*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2563eb?style=for-the-badge&logo=github)](https://flick-works.github.io/BloodSync_React/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f172a?style=for-the-badge)](./LICENSE)

**Connect donors, hospitals, and blood banks in one fast, free, and open-source web application.**

[Live Demo](https://flick-works.github.io/BloodSync_React/) • [Features](#-features) • [Tech Stack](#-tech-stack) • [Setup Guide](#-local-setup) • [Demo Logins](#-demo-credentials) • [Security](#-security)

</div>

---

## ✨ Features

- **Role-Based Portals (`Donor`, `Hospital`, `Blood Bank`):**
  - **Donor / User:** Request blood, schedule donations, track live status, and print verified certificates.
  - **Hospital:** Submit routine or **urgent emergency** blood requests, track fulfillment, and confirm receipt.
  - **Blood Bank:** Manage stock with **draft Save/Discard confirmation** and color-coded level bars, verify donations (auto-increment stock + unlock certificate), approve/deduct requests atomically, and hear a repeating **Web Audio API siren** for urgent pending orders.
- **ABO / Rh Blood Compatibility Engine:** Automatically surfaces compatible donor blood groups when exact stock is low.
- **Free Interactive Maps (`Leaflet` + `OpenStreetMap`):** Zero API key required — List/Map toggle on Centers, Haversine GPS distance sorting, and direct Google Maps turn-by-turn directions.
- **Formal Printable Certificates + QR Verification:** Crimson-and-gold A4 certificate with Blood Bank name, official circular stamp, live scannable **QR code**, and public verification resolver (`/verify`).
- **Live Updates Without Refresh:** Supabase Realtime (`postgres_changes`) + cross-tab instant sync.
- **Sanitized CSV Export:** Formula-injection protected report downloads for Excel/Google Sheets.
- **Mobile Responsive & Skeleton Loaders:** Smooth shimmer skeletons, horizontal scrollable mobile nav, and clean modern hospital UI.
- **100% Free Stack:** React, Vite, Supabase Free Tier, OpenStreetMap, and GitHub Pages — zero paid APIs required.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 6, React Router (`HashRouter`), Lucide Icons |
| **Styling** | Custom modern hospital design system (responsive, print-ready) |
| **Backend / DB / Auth** | Supabase (PostgreSQL, Auth, Realtime, Row Level Security, RPC) |
| **Maps** | Leaflet + OpenStreetMap (100% free, no API key) |
| **Hosting / CI** | GitHub Pages + GitHub Actions |

---

## 🔑 Demo Credentials

After creating these test accounts in your Supabase project (via the **Register** page or **Authentication → Users**), all three portals share password **`admin123`**:

| Role | Email | Password |
|:---:|---|:---:|
| Blood Bank | `bank@bloodsync.com` | `admin123` |
| Hospital | `hospital@bloodsync.com` | `admin123` |
| Donor / User | `user@bloodsync.com` | `admin123` |

---

## ⚡ Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/Flick-Works/BloodSync_React.git
cd BloodSync_React

# 2. Install dependencies
npm install

# 3. Create your local environment file
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (public publishable key only!)

# 4. Run database schema in Supabase SQL Editor
# Paste and execute: supabase/schema.sql
# (Optional demo centers: supabase/seed_centers.sql)

# 5. Start the dev server
npm run dev
```

---

## 🔐 Security

- Strict `.gitignore` blocks `.env`, keys, secrets, and `service_role` files from ever being committed.
- Only the **public `publishable` / `anon` key** is used in the frontend — never `service_role` / `secret`.
- **Supabase Row Level Security (RLS)** protects all private user tables (`donations`, `requests`, `notifications`, `inventory_logs`).
- **Atomic RPC (`fulfill_blood_request`)** prevents double-deduction race conditions via `SELECT ... FOR UPDATE`.
- Client-side **rate limiting**, **input sanitization**, **XSS HTML escaping** in map popups, and **CSV formula-injection protection**.
- Password reset uses **Supabase Auth** one-time email recovery tokens — no passwords are stored in app tables.

---

## 👤 Author

**Vansh**
- GitHub: [@Flick-Works](https://github.com/Flick-Works)
- Instagram: [@vansh._.patel31](https://instagram.com/vansh._.patel31)

---

## 🐘 Looking for the PHP + MySQL Version?

If you prefer the classic **PHP + MySQL (XAMPP)** version of BloodSync, check out the original repository:
- **Repository:** [Flick-Works/Vansh_BloodSync](https://github.com/Flick-Works/Vansh_BloodSync)

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
