<div align="center">
<a href="https://pcliment.is-a.dev/"><img src=".github/banner.svg" alt="SecDash: threat intelligence radar that analyzes IPs, domains, URLs and hashes" width="100%"></a>
</div>

<div align="center">

**English** · [Español](README.es.md)

# 🛡️ SecDash

### `> SECURITY_MONITOR_INITIALIZED`

[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![VirusTotal](https://img.shields.io/badge/VirusTotal-394EFF?style=for-the-badge&logo=virustotal&logoColor=white)](https://www.virustotal.com/)
[![AbuseIPDB](https://img.shields.io/badge/AbuseIPDB-CC0000?style=for-the-badge&logoColor=white)](https://www.abuseipdb.com/)
[![i18n](https://img.shields.io/badge/i18n-ES%20%7C%20EN-blue?style=for-the-badge)]()

**Threat intelligence dashboard with a web interface. Checks IPs, domains, URLs and file hashes against VirusTotal (70+ engines) and AbuseIPDB in real time.**

> Features marked with ★ are highlighted extras.

[▶ Try the demo](https://pablo7843.github.io/SecDash/) · [🐛 Report a bug](https://github.com/pablo7843/secdash/issues)

</div>

---

## 📖 Description

SecDash is a threat intelligence tool that acts as a secure proxy to the VirusTotal and AbuseIPDB APIs. The API keys live only on the backend (environment variables) and are never exposed to the client. The Express server itself serves the frontend, so you just open `http://localhost:3000`, with no Live Server and no files to open by hand.

---

## ✨ Features

### Analysis
- **IP** — VirusTotal (70+ engines) + AbuseIPDB: abuse score, history, Tor node detection, ISP, network, RIR
- **Domain** — Registrar, WHOIS dates, categories, tags, reputation and detections per engine
- **URL** — Submission and real-time polling of results from VirusTotal
- **File hash** ★ — File analysis by MD5, SHA-1 or SHA-256: type, magic bytes, size, every hash with a copy button, first seen, detected names
- **Bulk scan** ★ — Paste up to 10 mixed IPs, domains, URLs and hashes: it detects each type, understands `hxxps://bad[.]com` and, when the API limit is hit, waits a minute and retries
- **Demo mode** ★ — `DEMO` button (or `?demo` in the URL): made-up data to try everything with no keys and no network

### Intelligence
- **Combined Threat Score** ★ — A 0-100 score that combines VirusTotal and AbuseIPDB in a single visual indicator with an animated bar and color code (green / yellow / red). If any engine flags it, or AbuseIPDB reaches 25%, it never drops below 40 (medium risk)
- **Detections per engine** — Table with the engine name, result and category; shows up to 25 positive detections
- **Persistent history** — Last 50 analyses in localStorage, filterable by type and verdict

### UX / UI
- **Auto-open** ★ — The launch script starts Docker (or Node.js) and opens the browser automatically
- **Bilingual EN / ES** ★ — Starts in the browser's language, with a toggle in the header remembered in localStorage; server errors are translated too
- **Live health check** ★ — The header badges (`ONLINE · VT · ABUSE`) query `/health` every 30 s
- **Toasts** ★ — Pop-up notifications in the top right corner for every action
- **Markdown report** ★ — For one analysis or the whole bulk scan, ready for a ticket: links are defanged (`hxxps://bad[.]com`)
- **Pixel art** — Pixel fonts served locally, with no requests to Google Fonts
- **JSON export** ★ — Downloads the raw data of any result
- **Copy to clipboard** ★ — ⎘ button on IPs, domains, URLs and every hash
- **Keyboard shortcuts** ★ — `Ctrl+1…6` to switch tabs, `Enter` to scan
- **History filters** ★ — By type (IP / Domain / URL / Hash) and verdict
- **Escaped third-party data** — File names, WHOIS and engine results are never interpreted as HTML; tests check it
- **Rate limiting** — 60 requests / 15 min per IP to protect the API quotas
- **In-memory cache** ★ — 5-minute TTL on the lookup routes; avoids redundant API requests

---

## 🛠️ Tech stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js 24 + Express |
| **HTTP client** | Axios |
| **Security** | express-rate-limit · CORS · non-root user in Docker |
| **Cache** | In-memory Map with TTL (no extra dependencies) |
| **Frontend** | HTML + CSS + vanilla JS · own i18n |
| **Deployment** | Docker (multistage) · docker-compose · Koyeb |
| **APIs** | VirusTotal v3 · AbuseIPDB v2 |

---

## 🏗️ Architecture

```
Browser → http://localhost:3000
              │
              │  GET /          → serves public/index.html
              │  fetch('/api/…') → secure proxy to the APIs
              ▼
┌──────────────────────────────────────┐
│           Express Backend            │
│                                      │
│  Static → public/index.html          │
│                                      │
│  /api/virustotal/ip/:ip       ─────► VirusTotal API
│  /api/virustotal/domain/:d    ─────► VirusTotal API
│  /api/virustotal/url          ─────► VirusTotal API
│  /api/virustotal/analysis/:id ─────► VirusTotal API
│  /api/virustotal/hash/:hash   ─────► VirusTotal API  ★
│  /api/abuseipdb/check/:ip     ─────► AbuseIPDB API
│                                      │
│  In-memory cache (5 min TTL)  ★      │
│  Rate limiter (60 req / 15 min)      │
│  CORS · API keys in env vars         │
└──────────────────────────────────────┘
```

---

## 🚀 Quick start

### Requirements
- Node.js 22+ **or** Docker
- Free API keys from [VirusTotal](https://www.virustotal.com/gui/join-us) and [AbuseIPDB](https://www.abuseipdb.com/register)

```bash
# Clone the repository
git clone https://github.com/pablo7843/secdash.git
cd secdash
```

### 1 · Set the environment variables

```bash
cp .env.example .env
# Edit .env and add your API keys
```

### 2a · With Node.js (without Docker)

```powershell
# Windows — starts the server and opens the browser automatically
.\start-node.ps1
```

```bash
# Linux / macOS
npm install && npm start
# Open http://localhost:3000
```

Run the tests with `npm test`; they need no keys and never go online.

### 2b · With Docker

```powershell
# Windows — builds, starts and opens the browser in one command
.\start.ps1
```

```bash
# Linux / macOS
./start.sh
```

```bash
# Manual
docker compose up --build -d
# Open http://localhost:3000
```

> **Note:** There is no need to open any `.html` file by hand. Express serves the frontend directly at `http://localhost:3000`.

---

## 🐳 Docker (manual)

```bash
# Build
docker build -t secdash .

# Run
docker run -p 3000:3000 \
  -e VIRUSTOTAL_API_KEY=your_key \
  -e ABUSEIPDB_API_KEY=your_key \
  secdash

# With docker-compose (recommended — reads .env automatically)
docker compose up --build -d

# Stop
docker compose down

# Logs
docker compose logs -f secdash
```

---

## ☁️ Deploying to Koyeb (free, 24/7)

1. Push the repo to GitHub
2. Go to [koyeb.com](https://www.koyeb.com) and create an account
3. **New Service → GitHub → select this repo**
4. Koyeb detects the `Dockerfile` automatically
5. Under **Environment Variables** add:
   - `VIRUSTOTAL_API_KEY` = your key
   - `ABUSEIPDB_API_KEY` = your key
   - `ALLOWED_ORIGIN` = URL of your service on Koyeb
6. Deploy → in 2 minutes it is online 24/7

The frontend is served by the backend itself, so `API_BASE = '/api'` works in any environment without changes.

---

## 📡 API endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Server status and whether the keys are set |
| `GET` | `/api/virustotal/ip/:ip` | Analyzes an IP (IPv4 or IPv6) |
| `GET` | `/api/virustotal/domain/:domain` | Analyzes a domain |
| `POST` | `/api/virustotal/url` | Submits a URL for scanning |
| `GET` | `/api/virustotal/analysis/:id` | Result of an analysis (polling) |
| `GET` | `/api/virustotal/hash/:hash` | Analyzes a file by MD5 / SHA-1 / SHA-256 ★ |
| `GET` | `/api/abuseipdb/check/:ip` | IP reputation (IPv4 only) |

All lookup routes (ip, domain, hash, abuseipdb) have a **5-minute in-memory cache**. Error messages come in English or Spanish, depending on the `Accept-Language` header.

---

## 📂 Project structure

```
secdash/
├── public/
│   ├── index.html          # Whole frontend (EN/ES i18n, 6 tabs)
│   ├── demo.js             # Made-up data for demo mode  ★
│   ├── scene.svg           # Radar on the start screen
│   └── fonts/              # VT323 and PC Sec Head, with their OFL licenses
├── src/
│   ├── index.js            # Express server + static files
│   ├── clients/
│   │   ├── virustotal.js   # Axios client — VirusTotal
│   │   └── abuseipdb.js    # Axios client — AbuseIPDB
│   ├── routes/
│   │   ├── virustotal.js   # /api/virustotal/* routes (incl. /hash)
│   │   └── abuseipdb.js    # /api/abuseipdb/* routes
│   └── utils/
│       ├── cache.js        # In-memory cache with TTL  ★
│       └── i18n.js         # Errors in English or Spanish
├── test/
│   ├── api.test.js         # API tests (node:test)
│   └── ui.test.js          # Interface tests: XSS, bulk, demo and report
├── .env                    # API keys (do not add to git)
├── .env.example            # Environment variables template
├── .gitignore
├── Dockerfile              # Multistage build, non-root user
├── docker-compose.yml      # Orchestration with env_file  ★
├── start.ps1               # Windows launcher (Docker)   ★
├── start-node.ps1          # Windows launcher (Node.js)  ★
├── start.sh                # Linux/macOS launcher        ★
└── package.json
```

---

## ⌨️ Keyboard shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + 1` | IP tab |
| `Ctrl + 2` | Domain tab |
| `Ctrl + 3` | URL tab |
| `Ctrl + 4` | Hash tab |
| `Ctrl + 5` | Bulk Scan tab |
| `Ctrl + 6` | History tab |
| `Enter` | Start the scan in the active tab |

---

## 👤 Author

**Pablo Climent**

[![Portfolio](https://img.shields.io/badge/Portfolio-0d1117?style=flat-square&logo=vercel&logoColor=00ff41)](https://pcliment.is-a.dev/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/pabloclimentsanfelix)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/pablo7843)

---

<div align="center">

`THREAT_INTEL: ACTIVE` · `APIS: VT + ABUSEIPDB` · `i18n: ES | EN` · `DEPLOY: KOYEB`

</div>
