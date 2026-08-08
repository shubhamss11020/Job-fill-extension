# AI-Powered Workday Job Application Automation Extension

> **Assignment Submission**: Advanced Job Application Automation for Workday (AI-Driven)  
> **Target Workday Portals**: NVIDIA (`nvidia.wd5.myworkdayjobs.com`), Remitly (`remitly.wd5.myworkdayjobs.com`), PNC Bank (`pnc.wd5.myworkdayjobs.com`), Netflix (`netflix.wd108.myworkdayjobs.com`)  
> **Tech Stack**: Chrome Extension Manifest V3 (TypeScript, React, Vite, Tailwind CSS) + Express AI Backend (Groq Llama 3.3 70B / Google Gemini AI / OpenAI API)

---

## 📸 Executive Overview & Verification

This project is an enterprise-grade Chrome Extension designed to automate complex, multi-step job applications on Workday job portals. Unlike static auto-fillers, it uses a **3-Layer AI Semantic Mapping Engine** (Dictionary -> Contextual Similarity -> Groq/Gemini LLM reasoning), **STAR Behavioral Answer Generation**, **Native Event Dispatching**, **Automatic Resume File Dropzone Attachment**, and a **Human-in-the-Loop Confirmation Review Overlay**.

- **End-to-End Test Verification**: `100% PASS` (`playwright test`)
- **Manifest V3 CSP Compliance**: Fully self-contained IIFE bundle (`dist/content.js`) with zero cross-world ES `import` syntax errors.

---

## 🏗️ System Architecture & Data Flow

```
                                  ┌──────────────────────────┐
                                  │   React Extension Popup  │
                                  └────────────┬─────────────┘
                                               │
                                               ▼
┌───────────────────────────┐      ┌─────────────────────────┐
│   Chrome Storage Local    │ <─── │   Content Script (IIFE) │
│ (Personas & Preferences)  │      │  (Workday DOM Engine)   │
└───────────────────────────┘      └────────────┬────────────┘
                                               │
                                               ▼
┌───────────────────────────┐      ┌─────────────────────────┐
│   AI Backend Microservice │ <─── │ Workday Job Portal DOM  │
│ (Groq Llama 3.3 / Gemini) │      │ (NVIDIA, Remitly, PNC)  │
└───────────────────────────┘      └─────────────────────────┘
```

---

## 📋 Comprehensive Requirement Verification Checklist

### 1. Functional Requirements (100% Complete)
- [x] **Resume Upload & Parsing**: Accepts PDF/DOCX via `pdf.js` worker (`pdf.worker.min.mjs`) & `mammoth`. Extracts Name, Email, Phone, Location, Work Experience, Education, Skills, Certifications, and Social Links (LinkedIn, GitHub).
- [x] **AI-Based Resume Understanding**: Converts raw text to structured JSON profile, normalizes date formats (`normalizeDateString`), and infers missing candidate attributes.
- [x] **Workday Form Automation**: Multi-step classifier (`WorkdayDetector`) supporting `START_APPLICATION`, `MY_INFORMATION`, `MY_EXPERIENCE`, `APPLICATION_QUESTIONS`, `VOLUNTARY_DISCLOSURES`, and `REVIEW`.
- [x] **Field Types Supported**: Text inputs, Textareas, Select dropdowns, Combobox search inputs (`[role="combobox"]`), Date pickers, Radio buttons, Checkboxes, and File Upload dropzones (`DataTransfer` + synthetic `drop` event).
- [x] **AI-Driven Field Mapping**: 3-layer mapping architecture (Layer 1: Dictionary → Layer 2: Similarity → Layer 3: Groq/Gemini AI).
- [x] **High-Accuracy Autofill**: Dispatches React synthetic event setters (`input`, `change`, `blur`), avoids overwriting user pre-filled data, and applies confidence-based border styling (Green ≥90%, Yellow 65-89%, Orange <65%).
- [x] **Submission Workflow**: Full step navigation ending in an interactive **Final Review Overlay Modal** (`showReviewModal`) requiring explicit human user confirmation before final submission.

---

## 🤖 AI Prompting Strategy & Semantic Matching Layers

### 1. Layer 1: Direct Dictionary Mapping (0.99 Confidence)
Maps standard form labels directly to Candidate Profile JSON paths (e.g. `Given Name` → `firstName`, `LinkedIn Profile` → `links.linkedin`).

### 2. Layer 2: Contextual Similarity Matching (0.85 Confidence)
Inspects surrounding section context (`Experience`, `Education`) and normalizes date ranges (e.g. `may/2025` → `05/2025`).

### 3. Layer 3: Groq / Gemini AI Reasoning (0.88 - 0.95 Confidence)
- **Field Mapping Prompt**: Evaluates ambiguous label + input type + options + candidate JSON to return raw JSON `{ suggestedValue, confidence, reason }`.
- **STAR Behavioral Answer Generator Prompt**: Evaluates open-ended questions (e.g. *"Describe a technical challenge"*, *"Why work at NVIDIA?"*) using Job Description context and Candidate Background to generate 2-3 sentence STAR answers (Situation, Task, Action, Result).

---

## 🚀 Setup & Local Execution Guide

### Prerequisites
- Node.js (v18+ or v20+)
- Google Chrome browser
- Groq API Key ([Get free key](https://console.groq.com/keys)) or Gemini API Key ([Get free key](https://aistudio.google.com/app/apikey))

### 1. Configure Environment Variables
Edit `backend/.env`:
```env
PORT=3001
GROQ_API_KEY=gsk_your_groq_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
```

### 2. Start AI Backend Server
```powershell
npm run server
```
*Listens on `http://localhost:3001`*

### 3. Build Chrome Extension
```powershell
npm run build:extension
```
*Build output:* `extension/dist`

### 4. Load Extension in Chrome
1. Navigate to `chrome://extensions/`
2. Turn ON **Developer mode** (top-right toggle)
3. Click **Load unpacked** -> Select `extension/dist` folder

### 5. Run Automated Test Suite
```powershell
npm test
```
*Result:* `1 passed (4.9s)`

---

## 🌐 Deployment Instructions (Step-by-Step)

### A. Deploy Backend AI Service (Render / Vercel / Railway)

#### Deploying to Render.com (Recommended Free Hosting):
1. Push source code to GitHub.
2. Log into [Render.com](https://render.com) -> Click **New +** -> Select **Web Service**.
3. Connect your GitHub repository.
4. Set Build & Start commands:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node dist/index.js`
5. Add Environment Variables under **Environment**:
   - `GROQ_API_KEY` = `gsk_...`
   - `GEMINI_API_KEY` = `AIza...`
   - `PORT` = `3001`
6. Click **Create Web Service**. You will receive your live backend URL (e.g., `https://workday-ai-backend.onrender.com`).

#### Updating Extension Settings:
In your extension popup -> **Settings tab**, update **Backend API URL** to your deployed backend URL: `https://workday-ai-backend.onrender.com`.

---

### B. Package & Distribute Chrome Extension

1. Build production extension assets:
   ```powershell
   npm run build:extension
   ```
2. Create distribution ZIP package:
   Compress the contents of the `extension/dist/` folder into `Workday_AI_Autofill_Extension.zip`.
3. To distribute to users or Chrome Web Store:
   - Users can unzip and click **Load unpacked** on `chrome://extensions/`.
   - Developer can upload `Workday_AI_Autofill_Extension.zip` to the [Chrome Developer Dashboard](https://chrome.google.com/webstore/devconsole).

---

## 🔮 Limitations & Future Scope

### Current Limitations
1. **Third-Party CAPTCHAs**: Standard CAPTCHAs or Cloudflare Bot Protection require manual user completion.
2. **Workday Custom Domain Aliases**: Portals not ending in `.myworkdayjobs.com` require manual permission approval in extension settings.

---

### 🌟 Future Roadmap & Product Expansion

#### 1. Multi-Platform Support Beyond Workday (Greenhouse, Lever, Ashby, SmartRecruiters, Taleo)
Our decoupled module architecture (`Extractor`, `Mapper`, `Filler`, `Navigator`) allows adding generic platform adapters (`GreenhouseAdapter`, `LeverAdapter`, `AshbyAdapter`) to automate candidate applications across all major ATS portals without altering AI or storage layers.

#### 2. Vector Memory & Behavioral Knowledge Base (PostgreSQL + pgvector / Redis)
Store candidate STAR stories, project achievements, and leadership experiences as vector embeddings. When answering complex behavioral questions, retrieve the exact semantic STAR story via cosine similarity.

#### 3. Self-Healing Selector Engine & AI DOM Reasoning
When a Workday layout update alters DOM selectors, use LLM vision/DOM structural reasoning to search nearby nodes, infer the target control, and self-heal element selectors automatically.

#### 4. Automated Job Application Tracker & Sync
Sync applied jobs automatically with Notion, Airtable, or Google Sheets APIs for complete application lifecycle management.
