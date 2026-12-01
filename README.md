# 🎓 LectureAI – Smart Lecture Notes Generator

AI-powered system that listens to live lectures and automatically generates structured notes in real-time.
**No database required** — all notes are saved as JSON files on your local system.

---

## 🏗️ Architecture

```
Audio Input → Groq Whisper (STT) → Groq LLaMA-3 (NLP) → Structured Notes → React UI
                                                                  ↕ WebSocket (real-time)
                                              Notes saved as JSON files on your disk
```

**Stack:**
- **Frontend:** Next.js 14 + TypeScript + Tailwind CSS + Zustand
- **Backend:** Node.js + Express + WebSocket
- **AI:** Groq Whisper (transcription) + Groq LLaMA-3 (notes generation) — **100% Free**
- **Storage:** Local file system (`backend/data/lectures/*.json`) — **No database**
- **Export:** PDF, DOCX, JSON

---

## 📁 How Data is Stored

Each lecture is saved as a single JSON file:

```
backend/
  data/
    lectures/
      abc-123-uuid.json    ← one file per lecture
      def-456-uuid.json
      ...
```

Each JSON file contains everything — title, transcript, notes, flashcards, keywords. You can open, copy, or back them up manually anytime.

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- Groq API key (free at https://console.groq.com)

### Step 1 — Install
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### Step 2 — Configure
```bash
# In /backend, copy the example
copy .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
DATA_DIR=./data/lectures
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key_here
```

Frontend — create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_WS_URL=ws://localhost:5000
```

### Step 3 — Run

**Option A: Double-click `start-app.bat`** (easiest)

**Option B: Two terminals**
```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

Open **http://localhost:3000**

---

## 🎯 How to Use

1. Click **New Lecture** → enter title + subject + language
2. Click **Start Recording** → allow microphone access
3. Speak naturally — notes appear every ~15 seconds
4. Click **Stop & Save** when done → AI generates final notes
5. Export as **PDF**, **DOCX**, or **JSON**
6. View past lectures in the sidebar — all stored locally

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/lectures` | Create lecture session |
| GET | `/api/lectures` | List all lectures |
| GET | `/api/lectures/:sessionId` | Get single lecture |
| PATCH | `/api/lectures/:sessionId` | Update lecture |
| DELETE | `/api/lectures/:sessionId` | Delete lecture file |
| POST | `/api/transcript/upload` | Upload audio → transcribe |
| GET | `/api/notes/:sessionId` | Get notes |
| POST | `/api/notes/:sessionId/finalize` | Generate final notes |
| GET | `/api/notes/:sessionId/export/pdf` | Export PDF |
| GET | `/api/notes/:sessionId/export/docx` | Export DOCX |
| GET | `/api/notes/:sessionId/export/json` | Export JSON |

---

## 🌟 Features

- ✅ Real-time speech-to-text via Groq Whisper
- ✅ Live notes generation via Groq LLaMA-3 (free)
- ✅ WebSocket push for instant UI updates
- ✅ No database — files saved locally
- ✅ Structured notes: headings, bullets, definitions, examples
- ✅ Flashcard generation
- ✅ Keyword extraction
- ✅ Search within notes
- ✅ Export PDF, DOCX, JSON
- ✅ Lecture history with full notes included
- ✅ Audio file upload support
- ✅ Multi-language support (9 languages)
- ✅ Dark/light mode
- ✅ Volume visualizer

---

## 🔑 Get Groq API Key (Free)

1. Go to https://console.groq.com
2. Sign up (no credit card)
3. Create API key
4. Paste in `backend/.env`

Groq free tier: 7,200 requests/day, Whisper + LLaMA-3 included.
