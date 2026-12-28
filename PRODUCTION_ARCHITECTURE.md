# RENTPRO — Production Architecture for 1,000,000+ Concurrent Users

This document outlines how RENTPRO is structured today and the exact horizontal scaling topology to operate smoothly at **1M+ users**.

## 1. Stateless API Layer (Already Implemented)
- **JWT Access + Rotating Refresh Tokens** stored hashed in MongoDB (`tokenVersion` enables instant revocation on user/staff suspension).
- **Zero server-side memory sessions** — run N replicas behind NGINX / AWS ALB / Cloudflare.
- **Compression, Helmet, CORS allowlists, tiered rate limiting**, and `/api/health` readiness probes.
- Graceful `SIGTERM` / `SIGINT` shutdown closes HTTP and MongoDB connection pools cleanly.

## 2. Database Scaling (MongoDB)
- **Indexes pre-configured**: compound indexes on `(status, intent, propertyType, price)`, `(status, location.state, location.city, location.area)`, `(role, agentCoverage.states, agentCoverage.cities)`, TTL auto-expiry index on `Otp`, unique `(survey, user)` index on `SurveyResponse`, and full-text search index on listings.
- **At 1M+ users**:
  - Deploy a **3-node MongoDB Replica Set** with readPreference=`secondaryPreferred` for public property feeds.
  - Enable **Sharding** by `location.state` / hashed `_id` for `properties`, `messages`, and `notifications`.
  - Offload heavy search & NLP scoring to **MongoDB Atlas Search / Elasticsearch / Typesense**.

## 3. Caching, Queues & Realtime
- **Redis Cluster**:
  - Distributed rate limiting (`rate-limit-redis`).
  - Cached hot search queries (TTL 30–60s) & active ads feed.
  - **BullMQ workers** for bulk email promotions, independent email ads, OTP dispatch, and Cloudinary webhook processing.
- **Socket.IO with Redis Adapter** (or SSE) for instant live chat updates & push notifications across web and Expo mobile (`expo-notifications`).

## 4. Media & CDN
- **Cloudinary** (`uploadImage`) handles automatic `f_auto,q_auto` resizing, WebP/AVIF delivery, and CDN edge caching worldwide.
- At peak load, switch to **direct browser/mobile signed uploads** to Cloudinary so binary traffic never hits Node.js pods.

## 5. Security & Trust
- **Server-side DTO projection** (`property.toPublicJSON(false)`) guarantees seller contact info & exact street address never leak in public endpoints.
- **In-chat contact-info masking** automatically redacts emails/phones inside anonymized inquiry threads.
- **Atomic MongoDB updates** prevent race conditions on:
  - Agent verification job acceptance (`findOneAndUpdate` with `acceptedBy: null`).
  - Agent withdrawal holds (`balance: { $gte: amount }`).
- **Role & Department RBAC** protects all 9 business department modules.
