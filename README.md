# ⚡ BustAI — Local-First Full-Stack AI Chat Platform

<p align="center">
  <img src="https://raw.githubusercontent.com/google/material-design-icons/master/symbols/web/psychology/materialsymbolsoutlined/psychology_48px.svg" width="96" height="96" alt="BustAI Logo" />
</p>

<p align="center">
  <b>A state-of-the-art, local-first ChatGPT-style AI platform and LLM orchestrator.</b><br>
  Zero cloud lock-in. 100% privacy. Run high-performance LLMs locally via Ollama or plug into frontier cloud APIs.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React_18_%2B_Vite_5-blue.svg?style=flat-square" alt="React 18" />
  <img src="https://img.shields.io/badge/Styling-Tailwind_CSS_3-06B6D4.svg?style=flat-square" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688.svg?style=flat-square" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Language-Python_3.11_%7C_TypeScript_5-3776AB.svg?style=flat-square" alt="Python & TypeScript" />
  <img src="https://img.shields.io/badge/Database-SQLAlchemy_%2B_SQLite-red.svg?style=flat-square" alt="SQLAlchemy" />
  <img src="https://img.shields.io/badge/Local_LLM-Ollama-purple.svg?style=flat-square" alt="Ollama" />
  <img src="https://img.shields.io/badge/App_Type-PWA_Installable-orange.svg?style=flat-square" alt="PWA" />
  <img src="https://img.shields.io/badge/Security-JWT_%2B_Role--Based_Access-green.svg?style=flat-square" alt="JWT Auth" />
</p>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Repository Structure](#-repository-structure)
- [Quick Start & Local Setup](#-quick-start--local-setup)
  - [Prerequisites](#prerequisites)
  - [1. Setup & Launch Ollama](#1-setup--launch-ollama)
  - [2. Backend Setup](#2-backend-setup)
  - [3. Frontend Setup](#3-frontend-setup)
- [Single-Process Production Deployment](#-single-process-production-deployment)
- [Admin Dashboard & Seeding](#-admin-dashboard--seeding)
- [Custom Ollama Personas & Modelfiles](#-custom-ollama-personas--modelfiles)
- [API Reference](#-api-reference)
- [Configuration Reference (.env)](#-configuration-reference-env)

---

## 🌟 Overview

**BustAI** delivers a polished, responsive, ChatGPT-grade web experience running directly on your hardware. By decoupling the interface from proprietary cloud ecosystems, BustAI allows you to converse with top open-weight models (**DeepSeek R1, Llama 3.2, Mistral, Phi-3, Qwen**) with ultra-low latency, zero data logging, and no subscription fees.

Equipped with **multi-user JWT authentication**, **role-based access control (RBAC)**, an **interactive admin dashboard**, and **PWA support**, BustAI is ready for both personal local usage and team-wide internal deployments.

---

## ✨ Key Features

- 💬 **ChatGPT-Grade Experience:** Ultra-responsive streaming responses using chunked HTTP transfer encoding, dynamic auto-scrolling, syntax-highlighted code blocks, and one-tap clipboard copying.
- 🔒 **100% Local & Private:** Chats, messages, and model interactions are stored locally in SQLite via SQLAlchemy. No conversation telemetry leaves your machine.
- 🔀 **Pluggable LLM Providers:** Primary integration with **Ollama**, with built-in architecture for direct cloud fallback providers (**DeepSeek API, Google Gemini**).
- 📱 **Progressive Web App (PWA):** Installable directly on Windows, macOS, Linux, Android, and iOS as a standalone native-like application.
- 🛡️ **Robust Authentication & RBAC:** Secure user registration, login, session validation via JWT (HS256), bcrypt password hashing, and granular user/admin permissions.
- 📊 **Comprehensive Admin Center:** Dedicated administrative dashboard for inspecting platform metrics, user lists, chat history moderation, and model availability.
- 📎 **File Attachment Ingestion:** Supports multi-file document uploads with dedicated static file serving and payload parsing.
- 🎭 **Custom Persona Modelfiles:** Includes pre-configured Ollama Modelfile setups (e.g., custom factual persona models) ready for instant compilation.

---

## 🏗 System Architecture

```mermaid
graph TD
    User([User / Browser / PWA]) -->|HTTP / Streaming| Frontend[React 18 + Vite + Tailwind CSS]
    
    subgraph Client_App [Client Layer]
        Frontend --> AuthContext[Auth Context / JWT State]
        Frontend --> ChatWorkspace[Chat Thread & Streaming State]
        Frontend --> AdminUI[Admin Control Center]
        Frontend --> PWAInstall[PWA Service / Manifest]
    end

    Frontend -->|REST API & SSE / Streaming| FastAPI[FastAPI Backend :8000]

    subgraph Backend_App [FastAPI Server]
        FastAPI --> AuthRouter[Auth & JWT Middleware]
        FastAPI --> ChatRouter[Chats & Streaming Controller]
        FastAPI --> AdminRouter[Admin Moderation & Analytics]
        FastAPI --> ModelRouter[Model Registry & Discovery]
        FastAPI --> StaticMount[Static File Server & SPA Fallback]
        
        AuthRouter --> SQLite[(SQLite Database / SQLAlchemy ORM)]
        ChatRouter --> SQLite
        AdminRouter --> SQLite
        
        ChatRouter --> LLMService{BaseLLMProvider}
    end

    LLMService -->|Local HTTP :11434| Ollama[Ollama Local Daemon]
    LLMService -.->|HTTPS API| CloudDeepSeek[DeepSeek API]
    LLMService -.->|HTTPS API| CloudGemini[Google Gemini API]
    
    subgraph Local_Inference [Local Hardware]
        Ollama --> DeepSeekR1[DeepSeek R1 / Llama 3.2 / Phi-3]
    end
```

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend Framework** | React 18 + TypeScript 5 | Component-driven, type-safe UI |
| **Build Tool** | Vite 5 | Lightning-fast HMR and bundle optimization |
| **Styling** | Tailwind CSS 3 | Modern dark/light responsive interface |
| **Routing** | React Router DOM 6 | Seamless client-side navigation |
| **Backend API** | FastAPI (Python 3.11+) | High-performance asynchronous REST endpoints |
| **Application Server** | Uvicorn (ASGI) | Production-ready HTTP/WebSocket server |
| **Database & ORM** | SQLite + SQLAlchemy 2.0 | Lightweight, robust relational storage |
| **Security & Auth** | Python-Jose (JWT) + Passlib (Bcrypt) | Secure password hashing & stateless token auth |
| **LLM Engine** | Ollama | Local model inference and streaming runtime |
| **Validation** | Pydantic v2 & Pydantic-Settings | Strict environment and schema enforcement |

---

## 📁 Repository Structure

```text
BustAI/
├── backend/                        # FastAPI REST API & LLM Service
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/             # API route handlers (auth, chats, admin, models)
│   │   ├── core/                   # Security, JWT, hashing, settings config
│   │   ├── db/                     # Database sessions, models, and admin seeders
│   │   ├── models/                 # SQLAlchemy ORM entities (User, Chat, Message, Model)
│   │   ├── schemas/                # Pydantic request/response validation schemas
│   │   └── services/llm/           # Pluggable LLM providers (Ollama, DeepSeek, Gemini)
│   ├── data/                       # Local SQLite DB and uploaded media
│   ├── requirements.txt            # Python backend dependencies
│   └── .env.example                # Backend environment configuration template
├── frontend/                       # React 18 + Vite Web Client
│   ├── src/
│   │   ├── components/             # Reusable UI (Sidebar, TopBar, ChatThread, ChatInput, Admin)
│   │   ├── contexts/               # React Auth & Theme state providers
│   │   ├── lib/                    # API client, HTTP utilities, streaming reader
│   │   ├── pages/                  # AuthPage, ChatPage, AdminPage
│   │   ├── styles/                 # Global styling and Tailwind imports
│   │   └── types/                  # Shared TypeScript interfaces
│   ├── package.json                # Frontend dependencies and scripts
│   ├── tailwind.config.js          # Custom theme tokens (ink, mist, ember, lagoon, pine)
│   └── vite.config.ts              # Vite configuration with proxy rules
├── models/                         # Custom personas & Modelfiles
│   └── phi3-abhijeet/              # Example customized Ollama persona definition
└── README.md
```

---

## 🚀 Quick Start & Local Setup

### Prerequisites

Ensure you have the following installed on your machine:
- **Python 3.11+**
- **Node.js 18+** & **npm**
- **[Ollama](https://ollama.ai)** (installed and running)

---

### 1. Setup & Launch Ollama

Start the Ollama daemon and pull your preferred model:

```bash
# Start Ollama service
ollama serve

# Pull models (e.g., DeepSeek R1, Llama 3.2, or Phi-3)
ollama pull deepseek-r1:8b
ollama pull llama3.2
```

---

### 2. Backend Setup

Open a terminal and navigate to the `backend/` directory:

#### On Linux / macOS:
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

#### On Windows (PowerShell):
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

> **API Server Running:** `http://127.0.0.1:8000`  
> **Interactive Swagger Documentation:** `http://127.0.0.1:8000/docs`

---

### 3. Frontend Setup

Open a second terminal and navigate to the `frontend/` directory:

#### On Linux / macOS:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

#### On Windows (PowerShell):
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

> **Web Application Running:** `http://127.0.0.1:5173`

---

## 📦 Single-Process Production Deployment

FastAPI is configured to automatically serve the compiled frontend as a unified, single-process web application:

1. **Build the frontend production bundle:**
   ```bash
   cd frontend
   npm run build
   ```
2. The built assets are output to `frontend_dist/`.
3. Start the FastAPI backend:
   ```bash
   cd backend
   uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
4. Access the full application directly at `http://localhost:8000`!

---

## 👑 Admin Dashboard & Seeding

BustAI automatically seeds a default administrator account on first startup:

- **Admin Email:** `admin@bustyai.dev`
- **Default Password:** `ChangeMe123!`

> [!WARNING]
> Change the default admin password in `backend/.env` before deploying on any shared network.

### Admin Privileges:
- View real-time platform statistics (Total Users, Active Chats, Messages count).
- Promote or demote user roles (`user` ↔ `admin`).
- Moderate and inspect user chat threads.
- Monitor active and synced Ollama models.

---

## 🎭 Custom Ollama Personas & Modelfiles

BustAI includes ready-to-use custom Ollama Modelfiles in the [`models/`](./models) directory.

To build and register a custom persona (e.g., `phi3-abhijeet`):

```powershell
cd models/phi3-abhijeet
ollama create phi3-abhijeet -f Modelfile
```

Once created, the new custom persona model will automatically appear in the BustAI model selector!

---

## 📡 API Reference

| Method | Endpoint | Description | Auth Required |
|---|---|---|:---:|
| `POST` | `/api/auth/register` | Register a new user | No |
| `POST` | `/api/auth/login` | Authenticate and obtain JWT access token | No |
| `GET` | `/api/auth/me` | Retrieve current authenticated user profile | Yes |
| `GET` | `/api/models` | List all available local & cloud models | Yes |
| `GET` | `/api/chats` | List all conversation threads for user | Yes |
| `POST` | `/api/chats` | Create a new conversation | Yes |
| `GET` | `/api/chats/{id}` | Retrieve chat details with message history | Yes |
| `PATCH` | `/api/chats/{id}` | Rename conversation title or change model | Yes |
| `DELETE` | `/api/chats/{id}` | Delete conversation and messages | Yes |
| `POST` | `/api/chats/{id}/messages/stream` | Stream prompt response from LLM | Yes |
| `GET` | `/api/admin/stats` | Platform usage analytics (Admin only) | Admin |
| `GET` | `/api/admin/users` | List and manage users (Admin only) | Admin |
| `GET` | `/api/admin/chats` | Global chat moderation (Admin only) | Admin |

---

## ⚙️ Configuration Reference (`.env`)

| Variable | Default Value | Description |
|---|---|---|
| `APP_NAME` | `BustAI API` | Application title |
| `JWT_SECRET_KEY` | `change-me-before-production` | Secret key for signing JWT tokens |
| `JWT_ALGORITHM` | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` (24 hours) | Token lifespan |
| `DATABASE_URL` | `sqlite:///data/bustyai.db` | SQLAlchemy database connection URI |
| `LLM_PROVIDER` | `ollama` | Active provider (`ollama`, `deepseek`, `gemini`) |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama local daemon endpoint |
| `DEFAULT_MODEL` | `deepseek-r1:8b` | Default selected model on new chats |
| `ADMIN_EMAIL` | `admin@bustyai.dev` | Initial admin account email |
| `ADMIN_PASSWORD` | `ChangeMe123!` | Initial admin account password |
| `MAX_UPLOAD_SIZE_MB` | `10` | Maximum file upload size |
| `CORS_ORIGINS` | `http://localhost:5173,...` | Allowed CORS origins for web client |
