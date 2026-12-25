<div align="center">

# bop.

### **The internet's little toolbox.**
*Tasteful utilities, made to stand out — free, open-source, and privacy-first.*

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Groq AI](https://img.shields.io/badge/Groq-GPT_OSS_120B-FC4C01?style=flat-square)](https://groq.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-black?style=flat-square)](./LICENSE)

</div>

---

## Overview

**BOP** is a unified, privacy-first, open-source digital utility platform that replaces dozens of ad-heavy converter sites with one calm, tactile workbench.

Instead of uploading sensitive files to unknown servers for trivial operations, BOP uses a **three-mode execution architecture**:

- **Mode A — On-Device Local Processing (Preferred):** 30+ browser utilities (PDF assembly, image resizing/cropping, JSON/JWT/Regex dev tools, QR decoding, financial calculators) run strictly inside your browser — zero network upload.
- **Mode B — Hardened FastAPI Server Engine:** 49 allowlisted server-side processors handle heavier PDF, image, archive, data, and university student workflows with magic-byte verification, isolated temporary workspaces, signed download tokens, and automatic TTL cleanup.
- **Mode C — Transparent AI Studio (Groq):** 12 structured AI operations powered by **Groq (`openai/gpt-oss-120b`)**, rendered with a rich Tier-1 Markdown renderer, explicit daily quotas, and zero prompt logging.

---

## Architecture

```mermaid
flowchart LR
    U["Browser Client (React 19 + Tailwind v4 + Framer Motion)"]
    U -->|"Mode A: On-Device"| Local["Local Browser Engines (pdf-lib, Canvas, WebCrypto, jsQR)"]
    U -->|"Mode B & C: /api/v1/* (X-BOP-Session)"| Proxy["Express / Vite Reverse Proxy (:3000)"]
    Proxy --> API["FastAPI Modular Monolith (:8000)"]

    subgraph Backend ["FastAPI Backend (d:/bop/backend)"]
        API --> Auth["HMAC-SHA256 Anonymous Session Guard"]
        API --> Catalog["95-Tool Registry & Intent Search"]
        API --> Files["Magic-Byte & ZIP/XXE Validator + Ephemeral Storage"]
        API --> Jobs["Bounded Async Job Engine (49 Allowlisted Processors)"]
        API --> AI["Groq AI Orchestrator (12 Allowlisted Ops)"]
        API --> Cleanup["Scheduled TTL Cleanup Worker"]
    end

    AI -->|"HTTPS + Retries"| Groq["Groq Cloud (openai/gpt-oss-120b)"]
```

---

## What's Inside (79 Live Interactive Tools · 95 Catalog Entries)

All **12 BOP categories** are populated with real, working utilities:

| Category | Highlights |
| --- | --- |
| **PDF & Documents** | Merge, Split, Compress, Rotate, Extract Pages, Remove Pages, Reverse Pages, PDF-to-Images, **Images-to-PDF (Notes Compiler)**, Text Extractor, Page Counter, Metadata Stripper, **AES-256 Password Protect** |
| **Image Studio** | Resize, Compress, Crop, Format Converter (PNG/JPEG/WebP/BMP/GIF), Rotate & Flip, Filters (Grayscale/Sepia/Blur/Sharpen/Invert), Text Watermark, Color Picker, Image-to-Base64, Metadata Viewer |
| **University Student & Academic** | **Citation Generator (APA 7th, MLA 9th, Chicago, IEEE, BibTeX)**, **GPA / CGPA Calculator (4.0 & 10.0)**, **Final Exam Grade Needed Calculator**, Essay Readability & Speaking Time Analyzer, Exam Study Schedule Builder, Pomodoro Planner, **Notes-to-Anki Flashcards Exporter** |
| **AI Studio (Groq)** | Summarize, Translate, Rewrite, Grammar Assistant, Code Explainer, Text Extractor, Email Writer, Title Generator, **Lecture & Study Notes**, **Practice Quiz Generator**, **ELI5 Concept Explainer**, **Essay Outline Generator** |
| **Developer & Data Tools** | JSON Formatter & Validator, Large JSON Formatter, CSV ↔ JSON, CSV Deduplicator & Cleaner, Safe XML-to-JSON (XXE-protected), SQL Formatter, Safe Markdown-to-HTML, Base64, UUID, JWT Decoder, Regex Tester |
| **Text & Writing** | Word Counter, Character Counter, Case Converter, Unified Text Diff, Duplicate Line Remover & Sorter |
| **Calculators & Converters** | Percentage, EMI, GST, Exact Age, Compound Interest |
| **Security & Privacy** | Safe Archive Inspector (ZIP bomb & path-traversal guarded), File Checksum Verifier (MD5/SHA-1/SHA-256/SHA-512), Image EXIF/GPS Stripper, Password Strength & Entropy Auditor |
| **QR & Barcode** | QR Generator (PNG/SVG), QR Reader, **Wi-Fi QR Generator**, **Contact vCard QR Generator** |
| **Design & Color** | Color Palette Generator, **Image Palette Extractor**, **Favicon Bundle Generator (`.ico` + PNGs)** |
| **Productivity & Social** | Multi-File ZIP Bundler, **Social Media Image Resizer** (YouTube, Instagram, LinkedIn, X, OG Card), **UTM Campaign URL Builder** |

---

## Enterprise Security & Privacy Guarantees

- **Zero Mandatory Accounts, Zero IDOR:** Anonymous HMAC-SHA256 signed session tokens (`X-BOP-Session`) isolate uploads, jobs, and downloads per browser without forcing registration.
- **Short-Lived Signed Downloads:** Job artifacts are downloaded via HMAC-signed, time-bounded tokens with safe `Content-Disposition` and `X-Content-Type-Options: nosniff`.
- **Hardened File Validation:** True magic-byte signature verification (never trusting client `Content-Type`), filename extension consistency checks, ZIP path-traversal & decompression-bomb protection, XML `DOCTYPE`/`ENTITY` (XXE) blocking, and Pillow pixel-bomb limits.
- **Isolated Ephemeral Storage & TTL Cleanup:** Temporary uploads and workspaces live strictly outside the web root using opaque server-generated IDs and are purged deterministically + via background TTL sweep.
- **Abuse & Operational Controls:** Sliding-window rate limiting, bounded job concurrency & execution timeouts, idempotency keys, structured JSON logs with automatic secret/content redaction, security headers (CSP, HSTS, X-Frame-Options), and safe error envelopes that never leak stack traces or filesystem paths.

See [`SECURITY.md`](./SECURITY.md) for the full security policy.

---

## Backend API Surface (`/api/v1`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service liveness check |
| `GET` | `/api/v1/ready` | Dependency & worker readiness check |
| `GET` | `/api/v1/metrics` | Operational telemetry (requests, latency, jobs, cleanup) |
| `GET` | `/api/v1/categories` | All 12 categories with real registry counts |
| `GET` | `/api/v1/tools` | Filterable tool catalog (`category`, `processing_mode`, `server_executable`) |
| `GET` | `/api/v1/tools/{tool_id}` | Detailed tool metadata, schemas & privacy disclosure |
| `GET` | `/api/v1/search?q=...` | Universal & intent-aware tool discovery |
| `POST` | `/api/v1/files/upload` | Magic-byte validated temporary file upload |
| `GET` / `DELETE` | `/api/v1/files/{file_id}` | Owner-scoped file metadata & explicit deletion |
| `POST` | `/api/v1/jobs` | Create an allowlisted server-side processing job (`Idempotency-Key` supported) |
| `GET` | `/api/v1/jobs/{job_id}` | Poll owner-authorized job status & signed result URL |
| `POST` | `/api/v1/jobs/{job_id}/cancel` | Cancel an in-flight job |
| `GET` | `/api/v1/jobs/{job_id}/result` | Authorized artifact download (owner session or signed token) |
| `GET` | `/api/v1/ai/operations` | List all 12 allowlisted AI Studio operations & limits |
| `POST` | `/api/v1/ai/{operation}` | Execute a Groq-powered AI Studio operation |
| `GET` | `/api/v1/usage` | Session usage & daily AI quota status |

---

## Quickstart

### Prerequisites
- **Python 3.11+** & [`uv`](https://docs.astral.sh/uv/) (or `pip`)
- **Node.js 20+** & `npm`
- Optional: Free **Groq API Key** from [console.groq.com/keys](https://console.groq.com/keys)

### 1. Backend Setup (`http://127.0.0.1:8000`)

```bash
cd backend
uv venv --python 3.11
uv pip install -e ".[dev]"
cp .env.example .env
```

Edit `backend/.env` and paste your free Groq key:
```env
BOP_AI_PROVIDER=groq
BOP_GROQ_API_KEY=gsk_your_key_here
BOP_GROQ_MODEL=openai/gpt-oss-120b
```
*(Or set `BOP_AI_PROVIDER=mock` to test AI Studio locally without an API key.)*

Run the FastAPI server:
```bash
# Windows PowerShell
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload

# macOS / Linux
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend Setup (`http://localhost:3000`)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** in your browser. Interactive OpenAPI docs are available at **http://127.0.0.1:8000/docs**.

### 3. Docker (Backend)

```bash
cd backend
docker compose up --build
```

---

## Project Structure

```text
bop/
├── backend/                     # FastAPI modular monolith (/api/v1)
│   ├── app/
│   │   ├── api/v1/              # Health, tools, files, jobs, ai, usage routers
│   │   ├── core/                # Security, exceptions, logging, limits, telemetry, middleware
│   │   ├── processors/          # 49 allowlisted processors (pdf, images, academic, data, security, qr)
│   │   ├── providers/ai/        # Groq Cloud (openai/gpt-oss-120b) & mock dev adapter
│   │   ├── schemas/             # Pydantic v2 contracts
│   │   ├── services/            # Catalog, storage, files, jobs, AI, usage services
│   │   └── workers/             # Scheduled TTL cleanup worker
│   ├── Dockerfile               # Multi-stage non-root production container
│   ├── docker-compose.yml       # Read-only container with tmpfs ephemeral storage
│   └── pyproject.toml
├── frontend/                    # React 19 + Vite + Tailwind CSS v4 + Framer Motion
│   ├── src/
│   │   ├── components/rareui/   # WebGL FluidOrb, GooeyNav, 3D Folder, SpotlightCard, Markdown Renderer
│   │   ├── components/tools/    # 30 local React tools + dynamic ServerToolWorkspace for 49 backend tools
│   │   ├── components/search/   # Ultra-fluid spring-gliding Command Palette (Cmd+K / Ctrl+K)
│   │   ├── lib/                 # Typed FastAPI client, theme manager, Web Audio tactile sound engine
│   │   ├── pages/               # Home, Explore, Categories, ToolPage, AI Studio, Favorites, Recent, About
│   │   └── stores/              # Zustand live catalog hydration & local preferences
│   └── server.ts                # Streaming reverse proxy (/api/v1/* -> FastAPI) + dynamic sitemap
├── SECURITY.md                  # Security guarantees & responsible disclosure policy
└── README.md
```

---

## Credits & License

- UI design system, interactive 3D folders, GooeyNav, WebGL FluidOrb, and tactile motion patterns inspired by [Rare UI](https://www.rareui.com).
- Released under the **MIT License**.
