# SecureSom — Developer Setup Guide

## Overview

This Next.js app secures Som_Futures course videos by wrapping Whop-hosted content in a custom experience page that overlays a dynamic watermark tied to each student's identity.

---

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Then fill in your values from the Whop Developer Dashboard:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_WHOP_CLIENT_ID` | Developer Dashboard → Your App → Client ID |
| `WHOP_CLIENT_SECRET` | Developer Dashboard → Your App → Client Secret |
| `WHOP_API_KEY` | Developer Dashboard → API Keys |
| `NEXT_PUBLIC_APP_URL` | Your Vercel URL (after deployment) |

### 3. Run the dev server

```bash
npm run dev
# → http://localhost:3000
```

---

## Deployment (Vercel)

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/YOUR_USER/securesom.git
git push -u origin main
```

### 2. Import on Vercel

1. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
2. Add all 4 environment variables from `.env.example`
3. Deploy → copy your `https://securesom.vercel.app` URL

---

## Whop Developer Dashboard Configuration

1. Go to **Developer Dashboard → Your App → Settings**
2. Set **Base URL** → `https://securesom.vercel.app`
3. Set **Experience Path** → `/experience`
4. Under **Permissions**, enable:
   - `content:read`
   - `users:read`
   - `membership:read`
5. Save changes

---

## How the Security Works

```
Student clicks lesson
        ↓
Whop loads: https://securesom.vercel.app/experience
            ?token=<JWT>
            &lesson_id=<id>
            &membership_id=<id>
        ↓
middleware.ts checks token param exists (edge, < 1ms)
        ↓
experience/page.tsx (Server Component):
  ① getWhopUser(token)      → gets student email + id
  ② getWhopMembership(...)  → checks membership is active
  ③ getWhopLesson(...)      → gets video embed URL
        ↓
<SecureVideoPlayer> renders:
  - Whop video in iframe (full-speed CDN)
  - Canvas overlay (pointer-events: none)
  - Watermark: "student@email.com · ABC123"
  - Position randomises every 3–7 seconds
```

---

## File Structure

```
securesom/
├── app/
│   ├── layout.tsx               # Root layout
│   ├── globals.css              # Base styles / CSS vars
│   ├── experience/
│   │   ├── page.tsx             # Main secured experience (Server Component)
│   │   └── experience.module.css
│   └── access-denied/
│       ├── page.tsx             # Shown when auth/membership fails
│       └── denied.module.css
├── components/
│   └── SecureVideoPlayer.tsx    # Client component: iframe + canvas watermark
├── lib/
│   └── whop.ts                  # Server-side Whop API helpers
├── middleware.ts                # Edge: guard /experience routes
├── next.config.ts               # iframe/CSP headers
├── .env.example
└── tsconfig.json
```
