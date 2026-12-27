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
3. Copy `.env.example` to `.env` and add your Supabase **Project URL** and **Public Anon Key**:
   ```bash
   cp .env.example .env
   ```
   > **Security note:** Never commit `.env` or use a `service_role` key in the frontend.
4. Start the dev server:
   ```bash
   npm run dev
   ```
