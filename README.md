# RENTPRO — Smart Real Estate Platform (Web + Mobile + API)

A full-stack, production-ready real estate platform featuring:
- **`client/`** — Modern HTML, CSS & JavaScript web app (white background + orange `#F97316` brand design, custom SVG logo, animations, ripple click effects, smooth scrolling)
- **`mobile/`** — React Native (Expo) iOS/Android app with persistent `expo-secure-store` JWT sessions and consistent branding
- **`server/`** — Node.js, Express, MongoDB (Mongoose), JWT (Access + Rotating Refresh Tokens), Cloudinary media uploads, Nodemailer OTP & bulk email engine

## Quick Start

### 1. Backend API & Web Client (Single Command)
```bash
cd server
cp .env.example .env
npm install
npm run seed      # seeds demo users, properties, ads, surveys, agent wallets & tickets
npm run dev       # starts API + Web UI on http://localhost:5000
```
Open **`http://localhost:5000`** in your browser!

### 2. Mobile App (React Native Expo)
```bash
cd mobile
npm install
npx expo start
```
> On a physical device, update `DEFAULT_HOST` in `mobile/src/api.js` to your computer's LAN IP (or deployed HTTPS API URL).

### 3. Demo Accounts (Password: `RentPro123!`)
In development (`ALLOW_DEV_OTP=true`), the 6-digit email OTP code is displayed right on screen AND logged in the server console.
- **Super Admin:** `admin@rentpro.app`
- **Finance Staff:** `finance@rentpro.app`
- **Marketing Staff:** `marketing@rentpro.app`
- **Verification Ops Lead:** `ops@rentpro.app`
- **Property Mgmt Staff:** `pm@rentpro.app`
- **Landlord (Verified Auto-List):** `landlord@rentpro.app`
- **Landlord (Needs Verification):** `newlandlord@rentpro.app`
- **Renter:** `renter@rentpro.app`
- **Buyer:** `buyer@rentpro.app`
- **Verifying Agent (Lagos):** `agent@rentpro.app`
- **Verifying Agent (Abuja):** `agent.abuja@rentpro.app`

### 4. Production Architecture (1M+ Users Ready)
See [PRODUCTION_ARCHITECTURE.md](./PRODUCTION_ARCHITECTURE.md) and `docker-compose.yml` for horizontal scaling, MongoDB replica sets/sharding, Redis caching/queues, Cloudinary CDN, and security hardening.
