# Review Cards — NFC + QR Google Review admin

Admin-only web app for selling Google Review NFC + QR cards and keeping a simple record of who bought them.
Built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4 and Supabase.

- **No subscriptions for now.** A card works as soon as it is assigned to a client who has a Google Review link.
- Client details (business name, owner, phone, email, Google link, notes) are all **optional**.
- Every card has a number like `RC-0042`. It is printed under the QR code in the PNG / SVG downloads, and shown on the print sheet.

---

## Step-by-step: run it on your computer

### 1. Install Node.js
Install **Node.js 20 or newer** (LTS) from https://nodejs.org. Check in PowerShell:
```powershell
node -v
```

### 2. Create a Supabase project
1. Go to https://supabase.com → sign in → **New project**.
2. Pick a name, a strong database password, and the region closest to you (and to where you will host the site — see *Speed* below).
3. Wait until the project is ready.

### 3. Create the database
In Supabase open **SQL Editor → New query**, then paste and **Run** each file **in this order**:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_cards.sql` (bulk cards)
3. `supabase/migrations/0003_simple_clients.sql` (optional client details, no subscription, faster cards page)
4. `supabase/migrations/0004_delete_cards.sql` (delete cards and clients)
5. `supabase/migrations/0005_business_type.sql` (review comments that match each business)

### 4. Create your admin login
1. Supabase → **Authentication → Users → Add user → Create new user**. Enter your email + a strong password, tick **Auto Confirm User**.
2. Supabase → **Authentication → Sign In / Providers** (or *Settings*): turn **off** “Allow new users to sign up”, so nobody else can register.
3. Open `supabase/make_admin.sql`, replace the email with yours, run it in the SQL Editor. It should return your email.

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
1. **Cards → Generate** a batch of blank cards, then **Print sheet** or download each QR (PNG / SVG), or **Print-ready card** for the finished card artwork (see below).
2. **Clients → Add client** → fill in whatever you know, add the Google Review link, pick a blank card (or let a new one be created).
3. Open the card link (*Test* button) → it redirects to the Google Review page.

### Print-ready cards
**Print-ready card** downloads a 788 × 1248 px PNG (54 × 85.6 mm, about 370 dpi) of the finished card. It is the fixed picture
`public/card-template.png` with only that card's own QR code and number placed in the empty tile, so the logo, text, NFC mark
and QR always have the same size and position on every card. The NFC chip goes on the back, centred behind the ring
(about 39 mm from the left, 68 mm from the top, 20 mm round).
To change the design, replace `public/card-template.png` (same size, empty tile) and, if the tile moved, update the
`TILE_CENTER_*` numbers in `src/lib/card-art.tsx`.

---

## Speed

- `npm run dev` compiles every page the **first** time you open it, so it always feels slow. For the real speed, build once and run the production server:
  ```powershell
  npm run build
  ```
  ```powershell
  npm run start
  ```
- Keep your Supabase region and your hosting region (Vercel → Settings → Functions → Region) **close together**. Every page makes a few database calls; a far-away database is the biggest remaining delay.
- Supabase → **Project Settings → JWT Keys**: if your project still uses the legacy secret, switch to the new asymmetric signing keys. Then logins are verified locally, with no network call at all.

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
| Card link | `/r/<id>` — redirects to the client's Google Review link. A blank card, or a client with no link yet, shows a short message instead. Every scan/tap is counted on the card. |
| Card number | Every card has a unique code (`RC-0001`, `RC-0002`…). It is printed under the QR in downloads and on the print sheet, so you can always tell which card is which. |
| Change Google link | Client → **Edit**. The card link never changes, so printed cards keep working. |
| Clients | Business, owner, phone, email, Google link, notes — all optional. A client can have one or many cards. |
| Security | RLS on every table; only users in `admin_users` can read/write. No service-role key anywhere. |

The old subscription / payment tables and database functions are still in the database, unused, so they can be brought back later. The hourly expiry job is switched off by `0003`.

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
