# BlazeX Signals — Binance Futures Terminal & Quantum Scanner Hub

Built for **BlazeX Software Solutions** using **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Lenis**, **Recharts**, and **Firebase (Auth + Firestore + Storage + Cloud Functions)**.

---

## 1. Architecture & Folder Structure

```text
blazex-signals/
├── firestore.rules                        # Firestore Security Rules (enforces premium/APK access at DB level)
├── firestore.indexes.json                 # Composite Firestore indexes
├── storage.rules                          # Firebase Storage rules (public read, admin-only write)
├── firebase.json                          # Firebase configuration
├── functions/                             # Firebase Cloud Functions (onAuthUserCreated + dailyMaintenance)
├── scripts/seed.ts                        # Idempotent Firestore seeder (packages, coupons, signals, CMS)
├── src/
│   ├── middleware.ts                      # Cookie gate on /dashboard and /admin
│   ├── types/database.ts                  # Strict TypeScript interfaces for all 16 collections
│   ├── lib/
│   │   ├── firebase/client.ts             # Firebase Web SDK (Auth, Firestore, Storage, Analytics)
│   │   ├── firebase/admin.ts              # Firebase Admin SDK (Session cookies + privileged Firestore)
│   │   ├── auth.ts                        # Server-side session verification & staff RBAC
│   │   ├── audit.ts                       # Before/after admin audit logger
│   │   ├── data.ts                        # Public CMS, packages & free-signal server loaders
│   │   ├── defaults.ts                    # Default packages (4,900 / 10,000 / 25,000 LKR) & CMS copy
│   │   ├── email.ts                       # Optional Resend transactional email dispatcher
│   │   ├── i18n.ts                        # English / Sinhala UI dictionary
│   │   ├── rate-limit.ts                  # Sliding-window IP rate limiter
│   │   └── utils.ts                       # LKR formatting, WhatsApp URL builder, CSV sanitizer
│   ├── components/                        # Brand UI, Landing sections, Member Dashboard, 12 Admin modules
│   └── app/                               # App Router pages, API routes, Legal, PWA manifest, Sitemap
├── .env.example
└── vercel.json                            # Hourly Vercel Cron schedule
```

---

## 2. Step-by-Step Firebase Setup Guide

### Step 1: Enable Firebase Products (`crypto-x-957b1`)
1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project (`crypto-x-957b1`).
2. **Authentication → Sign-in method**:
   - Enable **Email/Password**.
   - Optionally enable **Google** provider and add your Vercel domain to **Authorized domains**.
3. **Firestore Database**:
   - Create database in **Production mode** (choose nearest region, e.g., `asia-south1`).
4. **Storage**:
   - Enable **Firebase Storage**.

### Step 2: Deploy Security Rules, Indexes & Cloud Functions
Install the Firebase CLI (`npm i -g firebase-tools`), sign in, and deploy rules & functions:
```bash
firebase login
firebase use crypto-x-957b1
firebase deploy --only firestore:rules,firestore:indexes,storage
cd functions && npm install && cd ..
firebase deploy --only functions
```

### Step 3: Configure Server Environment Variables (`.env.local` & Vercel)
Your Firebase web app config is already placed in `.env.local`. Next, generate a **Firebase Service Account key** for the server-side Admin SDK:
1. In Firebase Console, go to **Project Settings → Service Accounts → Generate new private key**.
2. Open the downloaded JSON file and add `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` to `.env.local` (replace newlines in `private_key` with `\n`) and in **Vercel → Settings → Environment Variables**.
3. Add a strong random `CRON_SECRET` (`openssl rand -hex 32`) and optional `RESEND_API_KEY`.

### Step 4: Seed Default Packages & Demo Data
```bash
npm install
npm run seed
```
This populates Firestore with:
- **Packages**: `1 Month Pro` (**LKR 4,900**), `3 Months Elite` (**LKR 10,000 · Best Value**), `Lifetime VIP` (**LKR 25,000 · VIP**)
- **Coupons**: `BLAZE10` (10% off), `VIP2000` (LKR 2,000 off)
- Demo Free & Premium signals, Android APK release `v2.4.0`, initial announcement, `siteSettings`, and `contentBlocks`.

### Step 5: Safely Create the First Admin User
**Never hardcode admin passwords or credentials in source code.**
1. Register or sign in with `thinethsilent@gmail.com` at `/register` or `/login` (or create the user in **Firebase Console → Authentication → Users**).
2. Run the admin promotion script (after adding Service Account credentials to `.env.local`):
   ```bash
   npm run make-admin -- thinethsilent@gmail.com
   ```
   *(Or manually in **Firestore Database → `users` → `{UID}`**, set `role: "admin"`, `plan: "Lifetime VIP"`, `is_lifetime: true`.)*
3. Sign in at `/login` — server session verification routes you directly to `/admin`.

---

## 3. Vercel Deployment Guide

1. Push the project to GitHub / GitLab / Bitbucket.
2. Import into **Vercel** and add all environment variables from `.env.example` (including `NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and `CRON_SECRET`).
3. Set `NEXT_PUBLIC_SITE_URL` to your Vercel domain (and add that domain under **Firebase Authentication → Settings → Authorized domains**).
4. Deploy! Both `vercel.json` (`/api/cron/daily-maintenance`) and Firebase Cloud Functions (`dailyMaintenance`) handle automatic expiry downgrades, 7d/1d renewal reminders, scheduled signals/announcements, and expired offer reversion.
