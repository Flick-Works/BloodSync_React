# BloodSync (React + Supabase)

Open-source smart blood coordination platform built with **React**, **Vite**, **Supabase** (PostgreSQL, Auth, Realtime, RLS), and **GitHub Pages**.

## Local Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/Flick-Works/BloodSync_React.git
   cd BloodSync_React
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and add your Supabase **Project URL** and **Public Publishable / Anon Key**:
   ```bash
   cp .env.example .env
   ```
   > **Security note:** Never commit `.env` or use a `service_role` / `secret` key in the frontend.
4. Run `supabase/schema.sql` inside your Supabase **SQL Editor**.
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Demo Credentials

After creating these test accounts in your Supabase project (via the **Register** page or **Authentication → Users**), you can test all 3 portals with password **`admin123`**:

| Role | Portal / Center Name | Email Address | Password | Location |
|:---:|---|---|:---:|:---:|
| Blood Bank | Ahmedabad Red Cross Blood Centre | `bank@bloodsync.com` | `admin123` | Ahmedabad |
| Hospital | Civil Hospital Regional Blood Center | `hospital@bloodsync.com` | `admin123` | Ahmedabad |
| User (Donor) | Demo User | `user@bloodsync.com` | `admin123` | Gujarat |
