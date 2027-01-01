# BriefReady — Requirement Intelligence Platform

**BriefReady** is an AI-powered Requirement Intelligence Platform designed for agencies, freelancers, and software teams. It transforms incomplete, ambiguous client project requests into structured, evidence-backed project briefs and actionable clarification workflows.

---

## 🌟 Key Features

- **6-Stage AI Requirement Analysis**:
  Driven by Google's **Gemini 3.5 Flash Lite** model, BriefReady analyzes raw client requests to:
  1. Extract explicit, concrete requirements.
  2. Identify subjective or vague statements (e.g., *"modern"*, *"fast"*, *"ASAP"*).
  3. Perform project-category-aware gap analysis to identify missing technical, timeline, and scope decisions.
  4. Classify findings into **Confirmed**, **Unclear**, and **Missing** scope.
  5. Enforce **verbatim evidence phrase matching** against the original client request to prevent AI hallucination.
  6. Generate structured, editable project briefs.
- **Client Clarification Portal**:
  Dedicated portal for clients to review requirements, answer priority-weighted clarification questions, submit change requests, and approve project briefs.
- **Real-Time Supabase Synchronization**:
  Full multi-user persistence backed by Supabase PostgreSQL (11 normalized tables with automatic trigger updates) and Row-Level Security (RLS).
- **BriefReady AI Assistant**:
  Context-aware conversational companion adapted for **Workspace Owner**, **Client**, and **Public Visitor** roles.
- **Deployment Manager**:
  Share live staging and production links, repository URLs, and access notes directly with clients.
- **Dual Mode Flexibility**:
  Seamlessly operates in **Supabase Cloud Mode** (production multi-user) or **Local Demo Mode** (offline fallback).

---

## 🔑 Demo Access Credentials

The application includes built-in demo credentials for immediate evaluation on both portals:

| Role | Portal Link | Email | Password |
| :--- | :--- | :--- | :--- |
| **Workspace Owner** | `/#/signin` | `owner@briefready.demo` | `Owner@2027BR` |
| **Client** | `/#/client-signin` | `client@briefready.demo` | `Client@2027BR` |

*Both login screens feature interactive one-click **Copy** and **Auto-fill** credential cards for easy testing.*

---

## 🏗️ Architecture & Technology Stack

```
 ┌─────────────────────────────────────────────────────────┐
 │                   React 19 + Vite SPA                   │
 │       (TypeScript, Tailwind CSS, Lucide React)          │
 └────────────────────────────┬────────────────────────────┘
                              │
               ┌──────────────┴──────────────┐
               │                             │
    ┌──────────▼──────────┐       ┌──────────▼──────────┐
    │ Supabase PostgreSQL │       │   FastAPI Backend   │
    │  & GoTrue Auth (RLS)│       │  (Python 3.12 / API)│
    └─────────────────────┘       └──────────┬──────────┘
                                             │
                                  ┌──────────▼──────────┐
                                  │  Google Gemini API  │
                                  │ (3.5 Flash Lite)    │
                                  └─────────────────────┘
```

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide Icons, Vite.
- **Backend Service**: Python 3.12, FastAPI, Pydantic v2, `google-genai` SDK, HTTPX.
- **Local Dev Server**: Express (`server.ts`) proxying `/api/*` to FastAPI.
- **Serverless Production**: Vercel Python Serverless Functions (`/api/index.py`).
- **Database & Auth**: Supabase PostgreSQL with 11 trigger-synced tables & RLS policies.

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js** v18+ and `npm`
- **Python** v3.11+
- **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/vedantuj-lab/Brief-Ready.git
cd Brief-Ready

# Install Node dependencies
npm install

# Install Python backend dependencies
pip install -r backend/requirements.txt
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Edit `.env` and set your credentials:
```ini
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
GEMINI_MODEL="gemini-3.5-flash-lite"

# Supabase Configuration
VITE_SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_PUBLISHABLE_ANON_KEY"
SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
```

### 3. Run Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🧪 Verification & Testing

BriefReady includes a comprehensive test suite covering TypeScript type safety, production build optimization, and end-to-end integration audits:

```bash
# Run TypeScript compilation checks
npm run lint

# Run Vite production build
npm run build

# Run end-to-end integration audit against live backend & Supabase
python e2e_audit.py
```

---

## 🌐 Production Deployment

### Option A: Unified Vercel Deployment (Recommended)
BriefReady is configured for zero-backend unified deployment on Vercel:
1. Connect your repository to **Vercel**.
2. Framework Preset: **Vite**. Output Directory: `dist`.
3. Add Environment Variables on Vercel Dashboard:
   - `GEMINI_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy**. Vercel automatically deploys the React SPA and Python serverless API.

### Option B: Render (Backend) + Vercel (Frontend)
Use the included [`render.yaml`](render.yaml) blueprint to deploy FastAPI on Render, and host the static frontend on Vercel.

---

## 📄 License

Distributed under the Apache 2.0 License. See `LICENSE` for details.
