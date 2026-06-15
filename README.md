# 📞 TeleCRM — Voice Broadcasting & Auto-Dialer Platform

A production-grade telephony CRM platform built with **Node.js**, **React**, and **PostgreSQL**.  
Matches your Voice Broadcasting, Auto-Dialer, and Call Logs UI from the screenshots.

---

## 🖥️ What's Included

| Module | Description |
|--------|-------------|
| **Voice Broadcasting** | Bulk auto-call campaigns with upload, slot/delay control, real-time status |
| **Auto Dialer** | Power dialer with agent disposition, real-time call status |
| **Call Logs (CDR)** | Complete call history: inbound / outbound / missed with color coding |
| **Contacts / Phonebook** | Add, import (Excel/CSV), search contacts |
| **IVR Builder** | Visual drag-and-drop IVR flow designer |
| **Dashboard** | Live stats, analytics chart, top agents |
| **Real-time** | Socket.IO for live campaign updates to UI |
| **Auth & Signup** | JWT-based authentication, dual self-signup (Admin & Agent roles) |
| **Nodemailer Verification** | Secure SMTP-based email confirmation/activation system for new registrants |
| **User Directory** | Admin view of active supervisor & agent login details, status, with seats deletion controls |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express.js |
| Frontend | React 18 + Vite + Tailwind CSS |
| Database | PostgreSQL 15 |
| Real-time | Socket.IO (WebSocket) |
| SIP/Telephony | FreeSWITCH ESL (stub included — ready to connect) |
| File Upload | Multer (Excel/CSV/Audio) |
| Auth | JWT (JSON Web Tokens) |
| Containerization | Docker + Docker Compose |
| AI_Brain | Whisper + Groq + ElevenLabs  |



---

## 🚀 OPTION A — Run with Docker (Recommended, Easiest)

### Prerequisites
- Install **Docker Desktop**: https://www.docker.com/products/docker-desktop/ 
- Install **Docker Compose** (included with Docker Desktop) 

### Steps

```bash
# 1. Extract the ZIP and go into the project folder
cd telephony-crm

# 2. Build and start all services (DB + Backend + Frontend)
docker-compose up --build

# 3. Wait ~2 minutes for everything to start
# You'll see: "🚀 Telephony CRM Backend running on port 5000"

# 4. Open browser
http://localhost:3000
```

### Demo Login
```
Email:    admin@demo.com
Password: Admin@123
```

### Stop
```bash
docker-compose down
```

---

## 🔧 OPTION B — Run Manually (Development)

### Prerequisites
- **Node.js 18+**: https://nodejs.org
- **PostgreSQL 14+**: https://www.postgresql.org/download/

### Step 1 — Setup PostgreSQL Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE telephony_crm;
\q

# Run schema (creates all tables + demo user)
psql -U postgres -d telephony_crm -f backend/migrations/schema.sql
```

### Step 2 — Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your database credentials:
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=telephony_crm
# DB_USER=postgres
# DB_PASSWORD=your_password
# JWT_SECRET=any_random_32+_character_string

# Start backend
npm run dev
# Backend runs on: http://localhost:5000
```

### Step 3 — Setup Frontend

```bash
# Open new terminal
cd frontend

# Install dependencies
npm install

# Start frontend
npm run dev
# Frontend runs on: http://localhost:3000
```

### Step 4 — Open Browser
```
http://localhost:3000
Login: admin@demo.com / Admin@123
```

---

## 🔌 Connecting Real SIP / FreeSWITCH (Production)

The platform currently runs in **simulation mode** (calls are simulated for demo).  
To connect real telephone calls:

### Install FreeSWITCH
```bash
# Ubuntu/Debian
curl -s https://files.freeswitch.org/repo/ubuntu/debian-release/fsstretch-repo.gpg | apt-key add -
echo "deb [signed-by=/usr/share/keyrings/freeswitch-archive-keyring.gpg] https://files.freeswitch.org/repo/ubuntu/ubuntu-focal focal main" > /etc/apt/sources.list.d/freeswitch.list
apt-get update && apt-get install -y freeswitch
```

### Connect TATA/Provider SIP Trunk
Edit `/etc/freeswitch/sip_profiles/external/tata_trunk.xml`:
```xml
<gateway name="tata">
  <param name="username" value="YOUR_SIP_USERNAME"/>
  <param name="password" value="YOUR_SIP_PASSWORD"/>
  <param name="proxy" value="sip.tata.com"/>
  <param name="register" value="true"/>
  <param name="caller-id-in-from" value="false"/>
</gateway>
```

### Install ESL for Node.js
```bash
cd backend
npm install modesl
```

### Enable in Code
Open `backend/src/services/sipService.js` and uncomment the `modesl` code blocks.  
Open `backend/src/services/broadcastService.js` and replace `simulateCall()` with FreeSWITCH ESL originate commands.

---

## 📁 Project Structure

```
telephony-crm/
├── backend/
│   ├── src/
│   │   ├── config/database.js          # PostgreSQL pool
│   │   ├── controllers/
│   │   │   ├── authController.js       # Login, register, profile
│   │   │   ├── campaignController.js   # Voice Broadcasting CRUD
│   │   │   ├── callLogController.js    # CDR, dashboard stats
│   │   │   ├── contactController.js    # Phonebook, Excel import
│   │   │   └── dialerController.js     # Auto-dialer
│   │   ├── middleware/
│   │   │   ├── auth.js                 # JWT middleware
│   │   │   └── upload.js               # Multer file upload
│   │   ├── routes/index.js             # All API routes
│   │   ├── services/
│   │   │   ├── broadcastService.js     # Campaign dialing engine
│   │   │   ├── dialerService.js        # Auto-dialer engine
│   │   │   └── sipService.js           # FreeSWITCH ESL (stub)
│   │   └── socket/index.js             # Socket.IO real-time events
│   ├── migrations/schema.sql           # Full DB schema + seed
│   ├── server.js                       # Express + Socket.IO entry
│   └── .env.example                    # Environment template
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.jsx             # Navigation sidebar
│   │   │   ├── Header.jsx              # Top bar with wallet/status
│   │   │   └── Modal.jsx               # Reusable modal
│   │   ├── context/
│   │   │   ├── AuthContext.jsx         # Auth state + JWT
│   │   │   └── SocketContext.jsx       # Socket.IO client
│   │   ├── pages/
│   │   │   ├── Login.jsx               # Login page
│   │   │   ├── Dashboard.jsx           # Stats + analytics
│   │   │   ├── VoiceBroadcasting.jsx   # ← Matches Screenshot 1 & 2
│   │   │   ├── AutoDialer.jsx          # ← Matches Screenshot 3
│   │   │   ├── CallLogs.jsx            # ← Matches Screenshot 4
│   │   │   ├── Contacts.jsx            # Phonebook
│   │   │   └── IVR.jsx                 # IVR flow builder
│   │   ├── services/api.js             # Axios API client
│   │   └── App.jsx                     # Router + protected routes
│   └── vite.config.js
│
├── docker-compose.yml                  # One-command deployment
└── README.md
```

---

## 📡 API Reference

### Auth
```
POST   /api/auth/login          { email, password }
POST   /api/auth/register       Unified registration { role: 'admin'|'agent', ... }
GET    /api/auth/companies      Fetch active company dropdown list (Public)
GET    /api/auth/verify         ?token=...&email=... verify and activate account
GET    /api/auth/profile
```

### Campaigns (Voice Broadcasting)
```
GET    /api/campaigns           ?type=broadcast&status=running
POST   /api/campaigns           { name, type, delaySeconds, slotCount }
POST   /api/campaigns/:id/start
POST   /api/campaigns/:id/stop
POST   /api/campaigns/:id/reset
GET    /api/campaigns/:id/report
POST   /api/campaigns/:id/contacts   { contacts: [{name, number, ...}] }
DELETE /api/campaigns/:id/contacts   ?type=dialled|all
```

### Auto-Dialer
```
POST   /api/dialer/start        { campaignId }
POST   /api/dialer/stop         { campaignId }
POST   /api/dialer/disposition  { contactId, disposition }
GET    /api/dialer/dispositions
```

### Call Logs
```
GET    /api/call-logs           ?mode=inbound&startDate=2024-01-01
GET    /api/call-logs/today
POST   /api/call-logs           { mode, callerNumber, duration, ... }
PUT    /api/call-logs/:id       { disposition, notes, flag }
```

### Contacts
```
GET    /api/contacts            ?search=name&page=1
POST   /api/contacts
POST   /api/contacts/import     multipart/form-data (file + columnMapping)
DELETE /api/contacts/:id
```

### Dashboard
```
GET    /api/dashboard/stats
GET    /api/dashboard/analytics ?days=7
```

---

## ⚡ Socket.IO Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `campaign:contact_update` | Server → Client | Real-time status per contact |
| `campaign:completed` | Server → Client | Campaign finished |
| `campaign:stopped` | Server → Client | Campaign stopped |
| `dialer:calling` | Server → Client | Auto-dialer calling a number |
| `dialer:call_result` | Server → Client | Call outcome returned |

---

## 🔐 Default Credentials

| Field | Value |
|-------|-------|
| Email | admin@demo.com |
| Password | Admin@123 |
| Role | admin |

**Change these immediately in production!**

---

## 📈 Production Checklist

- [ ] Change `JWT_SECRET` in `.env` (min 32 characters)
- [ ] Change database password
- [ ] Set `NODE_ENV=production`
- [ ] Set `FRONTEND_URL` to your actual domain
- [ ] Configure SSL/HTTPS (use Nginx + Certbot)
- [ ] Connect FreeSWITCH ESL for real calls
- [ ] Configure TATA SIP trunk in FreeSWITCH
- [ ] Setup TURN/STUN server (coturn) for WebRTC
- [ ] Setup file storage (AWS S3 / Cloudflare R2) for recordings
- [ ] Configure DLT registration (TRAI compliance)
- [ ] Setup monitoring (Prometheus + Grafana)

---

## 🆘 Troubleshooting

**Backend can't connect to DB:**
```bash
# Check PostgreSQL is running
pg_ctl status
# Or:
sudo systemctl status postgresql
```

**Port already in use:**
```bash
# Kill process on port 5000
npx kill-port 5000
```

**npm install fails:**
```bash
# Clear cache and retry
npm cache clean --force
rm -rf node_modules
npm install
```

**Docker compose fails:**
```bash
# Rebuild fresh
docker-compose down -v
docker-compose up --build
```

---

## 📞 Next Steps (Production Upgrade Path)

1. **Phase 1 (Now)**: Run this project, test all modules
2. **Phase 2**: Install FreeSWITCH, connect SIP trunk
3. **Phase 3**: Enable WebRTC browser calling (SIP.js)
4. **Phase 4**: Add AI calling layer (whisper + GROQ -LLM + ElevenLabs)
5. **Phase 5**: Multi-tenant SaaS billing, API keys




**Phase 4**: Add AI calling layer (whisper + Groq + ElevenLabs).Poora implement ho gaya! ✅
Kya bana:
AI Stack (3 APIs):

audio/stt.py → (WHISPER_MODEL) — caller ki awaaz text mein convert karta hai
services/llm.py → GROQ (LLM) — recruiter_prompt.txt padh ke intelligent response deta hai
audio/tts.py → ElevenLabs Multilingual v2 — AI response ko human-quality awaaz mein convert karta hai

Core Pipeline:

1) services/ai_call_handler.py → Main brain — pura pipeline orchestrate karta hai: Audio → STT → Intent → GPT-4o → TTS → Audio
2) routes/calls.py → 4 new endpoints — /calls/start, /calls/turn/audio, /calls/turn/text, /calls/end

3) audio/stream_handler.py → Real-time streaming — Twilio/Asterisk/ other SIP platform ke WebSocket chunks handle karta hai
4) services/ai_call_handler.py → Actual AI calling logic (LLM + TTS + STT Orchestration)
5) ai_brain/ → Full AI calling brain (STT, LLM, TTS, memory, streaming, voice synthesis)

Setup kaise karein:
bash# 1. Files apne ai_brain/ folder mein copy karein (replace existing)

# 2. .env file banayein
cp .env.example .env
# API keys bharo

# 3. Install
pip install -r requirements.txt

# 4. Start
python -m uvicorn main:app --reload --port 8000

API call flow:
POST /calls/start          → greeting audio milega
POST /calls/turn/audio     → audio file bhejo, AI response + audio wapis aayega  
POST /calls/turn/text      → text bhejo (testing ke liye)
POST /calls/end            → session band karoMainPY DownloadAi call 


✅ Phase 4 — AI Calling Layer Completed.

📌 Implemented AI Stack:
• Whisper STT → Caller voice ko text me convert karta hai.
• Groq LLM (Llama 3) → Intelligent recruiter conversation generate karta hai
• ElevenLabs TTS → AI response ko human-like voice me convert karta hai

📌 Core AI Pipeline Ready:
Caller Voice

→ STT (Whisper).
→ Intent Detection.
→ Conversation Manager.
→ Groq LLM.
→ TTS (ElevenLabs).
→ Voice Response.

📌 Implemented Components:
• audio/stt.py → Whisper speech-to-text.
• services/llm.py → Groq LLM integration.
• audio/tts.py → ElevenLabs voice generation.
• services/intent_engine.py → Intent detection system.
• services/ai_call_handler.py → Main orchestration pipeline.
• audio/stream_handler.py → Real-time audio streaming handler.
• routes/calls.py → AI call APIs.

📌 AI Call APIs Ready:
• POST /calls/start.
• POST /calls/turn/audio.
• POST /calls/turn/text.
• POST /calls/end.

📌 Telephony Architecture:
• Twilio removed ❌.
• Asterisk removed ❌.
• SIP/DID based telephony supported ✅.
• Compatible with telephony carriers/media bridge ✅.

📌 Features Completed:
✅ Real-time AI voice conversation.
✅ Session memory handling.
✅ Multi-turn conversation history.
✅ Recruiter AI persona support.
✅ Audio-to-audio pipeline.
✅ Intent-based response flow.
✅ Dynamic AI greeting generation.
✅ Audio response serving.

📌 Open Source / Cost Optimized:
• OpenAI removed ❌.
• Deepgram removed ❌.
• Whisper used for STT ✅.
• Groq used for LLM ✅.
• Open-source friendly architecture ✅.

📌 Current Status:
✅ Phase 4 AI Core Completed.
✅ Backend AI APIs Working.
✅ AI Pipeline Connected.
✅ Ready for SIP/DID integration.
✅ Ready for production testing.


---

*Built for production telephony operations. Replace simulation stubs with FreeSWITCH ESL for live calls.*


Role           Email                        Password    
Admin          admin@techrecruit.in          Admin@123
Supervisor     priya@techrecruit.in          Agent@123
Agent           amit@techrecruit.in           Agent@123
Company B       Adminadmin@quickhire.com      Admin@123