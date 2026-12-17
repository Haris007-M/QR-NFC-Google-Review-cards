# Review Cards — NFC + QR Google Review admin

Admin-only web app for selling and managing Google Review NFC + QR cards.
Built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4 and Supabase.

- Setup fee **PKR 1,000**, monthly subscription **PKR 500** (change in `src/lib/config.ts` **and** `confirm_payment()` in the SQL file).
- Payments are received manually (EasyPaisa, JazzCash, cash…) and recorded in the dashboard. No payment gateway.

---

## Step-by-step: run it on your computer

### 1. Install Node.js
Install **Node.js 20 or newer** (LTS) from https://nodejs.org. Check in PowerShell:
```powershell
node -v
```

### 2. Create a Supabase project
1. Go to https://supabase.com → sign in → **New project**.
2. Pick a name, a strong database password, and the region closest to Pakistan (e.g. *Mumbai* or *Singapore*).
3. Wait until the project is ready.

### 3. Create the database
1. In Supabase open **SQL Editor → New query**.
2. Open `supabase/migrations/0001_init.sql` from this folder, copy **all** of it, paste, click **Run**.
   It creates the tables, security rules (RLS), the payment/deactivation functions, the hourly expiry job and the `logos` storage bucket.

2b. Then do the same with `supabase/migrations/0002_cards.sql` (bulk cards). Run 0001 first, then 0002.

### 4. Create your admin login
1. Supabase → **Authentication → Users → Add user → Create new user**. Enter your email + a strong password, tick **Auto Confirm User**.
2. Supabase → **Authentication → Sign In / Providers** (or *Settings*): turn **off** “Allow new users to sign up”, so nobody else can register.
3. Open `supabase/make_admin.sql`, replace `you@example.com` with your email, run it in the SQL Editor. It should return your email.

### 5. Connect the app to Supabase
1. Supabase → **Project Settings → API** (or **API Keys**). Copy the **Project URL** and the **anon / publishable** key.
   **Never** use the `service_role` / secret key — this app does not need it.
2. In this folder open `.env.local` and fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

### 6. Install and start
In PowerShell, inside this folder:
```powershell
npm install
```
```powershell
npm run dev
```
Open http://localhost:3000 and sign in with the admin account from step 4.

### 7. Try the flow
1. **Clients → Add client** → fill details + Google Review link → *Create client*. Status is **Pending**.
2. Open the card link (*Test* button) → it shows “inactive”.
3. Click **Activate** → go through the 3 confirmations → status **Active**, next due date set.
4. Open the card link again → it redirects to the Google Review page.
5. Download the QR as **PNG** or **SVG**.

---

## Going live (real domain)

1. Push this folder to a GitHub repository (`.env.local` is git-ignored — keep it that way).
2. Go to https://vercel.com → **Add New → Project** → import the repository.
3. In **Environment Variables** add the same three variables, with
   `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` (your real domain, no trailing slash).
4. Deploy, then in Vercel → **Settings → Domains** add your domain and follow the DNS steps.
5. Supabase → **Authentication → URL Configuration** → set **Site URL** to `https://yourdomain.com`.

> **Important:** the QR codes and NFC chips contain `NEXT_PUBLIC_SITE_URL/r/<id>`.
> Set the real domain **before** printing cards or writing NFC chips, and never change the domain afterwards.

### Writing the NFC chip
Use a phone app such as **NFC Tools** → *Write* → *Add a record* → *URL/URI* → paste the card URL from the client page → write to the chip (NTAG213/215 works well). Optionally lock the chip after testing.

---

## How it works

| Thing | Where |
|---|---|
| Card link | `/r/<id>` — redirects only if status is Active **and** the due date has not passed; otherwise shows an inactive page. Every scan/tap is counted. |
| Change Google link | Client → **Edit**. The card link never changes, so printed cards keep working. |
| Record payment | `confirm_payment()` — one atomic DB transaction: saves payment(s), sets last payment date, next due date (+1 month), status Active. Blocks a duplicate within 2 minutes. Paying early extends from the current due date. |
| Auto-expiry | pg_cron runs `expire_subscriptions()` every hour. A client due 17 Jan stays active all of 17 Jan and is deactivated on 18 Jan (Pakistan time). |
| History | `payments` table (never overwritten) and `client_status_events` (every status change). |
| Security | RLS on every table; only users in `admin_users` can read/write. Status and payment fields can only change through the database functions. No service-role key anywhere. |

Check the expiry job in Supabase → **Integrations → Cron** (or run `select * from cron.job;`).

## Commands
```powershell
npm run dev
```
```powershell
npm run build
```
```powershell
npm run start
```

> Note: the folder name contains `&`, which breaks the usual `npx next` shims on Windows. The npm scripts call Node directly, so always use `npm run …`.
