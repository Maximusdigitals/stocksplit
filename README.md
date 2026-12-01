# my-hack — hackathon starter

A clean starting point for building a working app in 24–48 hours.
No experience needed: every file has a plain-English comment explaining what it does.

**What is inside (one line each):**
- **Next.js (App Router + TypeScript)** — the website framework: pages, routing, and building for production. TypeScript = JavaScript with type-checking, so typos get caught early.
- **Tailwind CSS** — styling by adding small class names (like `text-lg font-bold`) instead of writing CSS files.
- **shadcn/ui** — ready-made, good-looking Button, Card and Input components in `src/components/ui/`. Add more with `npx shadcn@latest add <name>`, e.g. `dialog`, `table`, `toast`.
- **Supabase** — free online database + login + file storage. See `src/lib/supabase.ts`.
- **Zustand** — a tiny way to share data (like a to-do list) between pages. See `src/lib/store.ts`.
- **lucide-react** — icons. Browse at https://lucide.dev and use like `<Rocket className="size-5" />`.

**Pages included:**
- `/` — landing page (`src/app/page.tsx`): hero, features, how-it-works, waitlist form.
- `/dashboard` — working example (`src/app/dashboard/page.tsx`): database status + a to-do list you can add to / delete from.

## Run it (on this VM — nothing to install on your phone)

```bash
cd ~/workspace/hackathon-starter/my-hack
npm install     # only needed once, or after setup.sh
npm run dev     # then open http://localhost:3000
```

Edit `src/app/page.tsx` and the page updates automatically — no restart needed.
Stop the server with `Ctrl+C`.

```bash
npm run build   # checks everything compiles, like a dress rehearsal before deploying
npm start       # runs the built version
```

## Deploy to Vercel (free, ~5 minutes)

Vercel = the company behind Next.js; it hosts your site for free.

1. Push this folder to GitHub (see the main README's Git section).
2. Go to https://vercel.com/new and click **Import** next to your repo.
3. Click **Deploy**. That's it — you get a live link like `my-hack.vercel.app`.
4. Later, add your Supabase keys in Vercel: Project → Settings → Environment Variables → add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then redeploy.

No account exists yet — Maxwell needs to create his own free Vercel account.

## Add Supabase: auth (login) + storage in 5 minutes

Supabase = database + login + file storage. Free tier is plenty for a hackathon.

1. Create a free account at https://supabase.com/dashboard and click **New project**. Pick any name/password and a region close to you.
2. In the project, go to **Project Settings → API** and copy the **Project URL** and **anon public key**.
3. In this folder: `cp .env.example .env.local` and paste the two values in. Restart `npm run dev`.
4. Open `/dashboard` — it should now say "Supabase is configured".
5. **Login (auth):** in Supabase go to **Authentication → Providers** and turn on **Email**. Then in code, `supabase.auth.signUp({ email, password })` creates a user — add a login form on the landing page when you need it.
6. **Storage (file uploads):** in Supabase go to **Storage → New bucket** (e.g. `uploads`, public). Then `supabase.storage.from("uploads").upload("file.png", file)` uploads a file.
7. **Database table:** in Supabase go to **Table Editor → New table** (e.g. `tasks` with a `text` column). Then `supabase.from("tasks").insert({ text: "hello" })` saves a row.

## Useful commands

```bash
npx shadcn@latest add dialog    # add a popup component
npx shadcn@latest add table     # add a table component
npm run lint                    # check for code mistakes
```

## Files to know

| File | What it is |
|---|---|
| `src/app/page.tsx` | Landing page — start here, change the words |
| `src/app/dashboard/page.tsx` | Dashboard example — copy it for new screens |
| `src/components/ui/` | Button, Card, Input (shadcn/ui) |
| `src/components/waitlist-form.tsx` | The email form on the landing page |
| `src/lib/supabase.ts` | Database connection (needs keys in `.env.local`) |
| `src/lib/store.ts` | Shared to-do list state (Zustand) |
| `.env.example` | Template for your secret keys — copy to `.env.local` |
