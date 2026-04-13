# BustAI

BustAI is a local-first, ChatGPT-style web application built with a React frontend and a FastAPI backend. It provides user authentication, persistent chat history, streaming responses from local models through Ollama, and an admin dashboard for managing users and conversations.

## 1. High-level architecture

### Frontend
- React + Vite + Tailwind CSS
- ChatGPT-style responsive shell with:
  - persistent sidebar chat history
  - streaming chat thread
  - model selector
  - auth screen
  - admin dashboard

### Backend
- FastAPI REST API
- JWT authentication
- Role-based access control for admins
- SQLite persistence via SQLAlchemy
- Modular LLM provider abstraction with an Ollama implementation
- Streaming chat endpoint using chunked HTTP responses

### Data flow
1. Users register or log in from the React client.
2. The backend issues a JWT token after validating credentials.
3. The frontend uses the token for all protected API calls.
4. Chats and messages are stored locally in SQLite.
5. When a user sends a prompt, the backend stores the user message, forwards the conversation to Ollama, streams the assistant response back to the frontend, and then persists the assistant reply.

## 2. Folder structure

```text
.
|-- backend/
|   |-- app/
|   |   |-- api/
|   |   |   `-- routes/
|   |   |-- core/
|   |   |-- db/
|   |   |-- models/
|   |   |-- schemas/
|   |   `-- services/
|   |       `-- llm/
|   |-- data/
|   |-- .env.example
|   `-- requirements.txt
|-- frontend/
|   |-- src/
|   |   |-- components/
|   |   |-- contexts/
|   |   |-- lib/
|   |   |-- pages/
|   |   |-- styles/
|   |   `-- types/
|   |-- .env.example
|   |-- package.json
|   |-- tailwind.config.js
|   |-- tsconfig.json
|   `-- vite.config.ts
`-- README.md
```

## 3. Database schema

### `users`
- `id` TEXT/UUID primary key
- `email` TEXT unique
- `name` TEXT
- `password_hash` TEXT
- `role` ENUM(`user`, `admin`)
- `created_at` DATETIME
- `updated_at` DATETIME

### `chats`
- `id` TEXT/UUID primary key
- `user_id` TEXT foreign key to `users.id`
- `title` TEXT
- `selected_model` TEXT nullable
- `created_at` DATETIME
- `updated_at` DATETIME

### `messages`
- `id` TEXT/UUID primary key
- `chat_id` TEXT foreign key to `chats.id`
- `role` ENUM(`system`, `user`, `assistant`)
- `content` TEXT
- `model_name` TEXT nullable
- `created_at` DATETIME

### `models`
- `id` TEXT/UUID primary key
- `name` TEXT unique
- `provider` TEXT
- `is_available` BOOLEAN
- `details_json` TEXT nullable
- `last_seen_at` DATETIME

## 4. Backend code overview

### Core backend areas
- `backend/app/main.py`
  - app bootstrap
  - CORS
  - router registration
  - database init and admin seeding
- `backend/app/core/security.py`
  - password hashing
  - JWT encode/decode
- `backend/app/api/routes/auth.py`
  - register, login, current-user endpoints
- `backend/app/api/routes/chats.py`
  - CRUD for chats
  - streaming message endpoint
- `backend/app/api/routes/admin.py`
  - admin stats
  - user management
  - chat moderation
- `backend/app/services/llm/`
  - pluggable LLM provider layer
  - Ollama adapter implementation

### Example API endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/models`
- `GET /api/chats`
- `POST /api/chats`
- `GET /api/chats/{chat_id}`
- `PATCH /api/chats/{chat_id}`
- `DELETE /api/chats/{chat_id}`
- `POST /api/chats/{chat_id}/messages/stream`
- `GET /api/admin/stats`
- `GET /api/admin/users`
- `PATCH /api/admin/users/{user_id}`
- `DELETE /api/admin/users/{user_id}`
- `GET /api/admin/chats`
- `GET /api/admin/chats/{chat_id}`
- `PATCH /api/admin/chats/{chat_id}`
- `DELETE /api/admin/chats/{chat_id}`

### Sample streaming request

```http
POST /api/chats/{chat_id}/messages/stream
Authorization: Bearer <token>
Content-Type: application/json

{
  "content": "Explain retrieval-augmented generation simply.",
  "model": "llama3.2"
}
```

## 5. Frontend code overview

### Key frontend screens
- `frontend/src/pages/AuthPage.tsx`
  - login and registration UI
- `frontend/src/pages/ChatPage.tsx`
  - chat workspace
  - streaming conversation handling
  - chat history CRUD
- `frontend/src/pages/AdminPage.tsx`
  - users table
  - conversation table
  - usage insights

### Key UI components
- `Sidebar`
  - chat list
  - new chat button
  - rename/delete actions
- `TopBar`
  - model selector
  - session controls
- `ChatThread`
  - conversation rendering
  - auto-scroll
- `ChatInput`
  - textarea + send interaction
- `UsersTable`, `ChatsTable`, `StatsCards`
  - admin tooling

## 6. Instructions to run locally

### Prerequisites
- Python 3.11+
- Node.js 18+
- Ollama installed and running locally

### Start Ollama
Install or start Ollama, then pull at least one local model.

```bash
ollama serve
ollama pull llama3.2
```

### Backend setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

On Windows PowerShell:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

### Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

### Default local URLs
- Frontend: `http://127.0.0.1:5173`
- Backend: `http://127.0.0.1:8000`
- Swagger docs: `http://127.0.0.1:8000/docs`

### Seeded admin account
The backend automatically seeds an admin account at startup using:
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_NAME`

Update these values in `backend/.env` before using the application on any shared machine.

## 7. Suggestions for scaling later

- Move from `create_all()` to Alembic migrations for schema versioning.
- Switch JWT storage from localStorage to secure httpOnly cookies.
- Add refresh tokens and session revocation.
- Introduce audit logging for admin actions.
- Add token usage, latency, and per-user analytics.
- Support multiple providers beyond Ollama by adding more `BaseLLMProvider` implementations.
- Queue long-running generations through a task worker if model latency becomes an issue.
- Add file uploads, retrieval pipelines, and conversation search.
- Serve the built React app directly from FastAPI for a single-process local deployment.
