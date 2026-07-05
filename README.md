# 🤖 Phong Vu AI Sales Agent

> **An intelligent conversational sales assistant for Phong Vu e-commerce — powered by OpenAI, RAG, and Voice AI.**
> [![Built for Hackathon](https://img.shields.io/badge/Hackathon-Retail%20Track-blue)](#)
> [![Next.js](https://img.shields.io/badge/Frontend-Next.js-black?logo=next.js)](#)
> [![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi)](#)
> [![OpenAI](https://img.shields.io/badge/AI-OpenAI-412991?logo=openai)](#)
> [![AWS](https://img.shields.io/badge/Deploy-AWS-FF9900?logo=amazonaws)](#)

---

## 📋 About

Phong Vu AI Sales Agent is a production-ready conversational AI assistant designed for the Phong Vu e-commerce platform. Unlike traditional chatbots, this agent serves as a **guided buying assistant** — it understands customer intent, retrieves real-time product data, compares options, and walks shoppers through to checkout.

### Problem

Online shoppers on Phong Vu lack real-time assistance during product discovery, resulting in:

- Low conversion rates on the website/app
- High drop-off during the product discovery phase
- Overloaded support teams handling basic product inquiries (specs, warranty, pricing)

### Solution

A multi-modal AI sales agent that provides:

- **Smart Product Consultation** — Understands natural language queries in Vietnamese, recommends products based on budget, use case, and preferences
- **Real-time Data Retrieval** — Queries live pricing, stock availability, and active promotions via function calling
- **Product Comparison** — Side-by-side spec comparison with AI-powered trade-off analysis
- **Voice Interaction** — Speak naturally in Vietnamese using Agora RTC + ConvoAI
- **Guided Checkout** — Add to cart, review orders, and receive bundle suggestions through conversation

### Target Metrics

| Metric                                          | Target                 |
| ----------------------------------------------- | ---------------------- |
| Website/App conversion rate increase            | 15–20% within 6 months |
| Customer drop-off reduction (product discovery) | 20%                    |
| Basic inquiry offload from human support        | 40%                    |

---

## 👥 Authors

| Name                            | Role         |
| ------------------------------- | ------------ |
| **Thai Tran Le** (Trần Lê Thái) | Co-developer |
| **Vuong Vo Le** (Võ Lê Vương)   | Co-developer |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                 FRONTEND — Next.js                   │
│  Chat UI · Product Browser · Compare · Voice Chat    │
│  Mobile-first · Responsive · Premium Design          │
└──────────────────────┬──────────────────────────────┘
                       │ REST + SSE + WebSocket
┌──────────────────────┴──────────────────────────────┐
│              BACKEND — Python FastAPI                 │
│  AI Agent Engine (OpenAI Function Calling)            │
│  ├─ Intent Router (GPT-4o-mini)                      │
│  ├─ RAG Engine (Embeddings + Qdrant)                 │
│  ├─ Tool Executor (search, compare, cart, stock)     │
│  └─ Session & Memory Manager (Redis)                 │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────────┐
│                    DATA LAYER                        │
│  PostgreSQL (RDS) · Qdrant (Vector DB) · Redis       │
└─────────────────────────────────────────────────────┘
```

### Tech Stack

| Layer           | Technology                          | Purpose                                           |
| --------------- | ----------------------------------- | ------------------------------------------------- |
| Frontend        | Next.js (App Router)                | SSR, responsive UI, streaming chat                |
| Backend         | Python FastAPI                      | Async API, AI orchestration, SSE streaming        |
| AI — Reasoning  | OpenAI GPT-4o                       | Complex consultation, comparison, recommendations |
| AI — Routing    | OpenAI GPT-4o-mini                  | Intent classification, FAQ, simple queries        |
| AI — Embeddings | OpenAI text-embedding-3-small       | RAG vector search                                 |
| Vector DB       | Qdrant (self-hosted)                | Semantic product search with hybrid filtering     |
| Database        | PostgreSQL (AWS RDS)                | Products, promotions, conversations, cart         |
| Cache           | Redis (AWS ElastiCache)             | Session memory, conversation history              |
| Voice           | Agora RTC + ConvoAI                 | Speech-to-text / text-to-speech in Vietnamese     |
| Workflows       | n8n Cloud Pro                       | Data pipeline orchestration                       |
| Scraping        | Bright Data / Apify                 | Product catalog collection                        |
| Deploy          | AWS (ECS Fargate + S3 + CloudFront) | Production infrastructure                         |

---

## ✨ Features

### AI Chat Agent

- 🧠 **3-tier smart routing** — Automatically routes queries by complexity to optimize cost and speed
- 🔧 **Function calling** — 9 specialized tools for product search, comparison, stock check, pricing, cart management
- 🇻🇳 **Vietnamese-native** — Natural conversation in Vietnamese with tech-savvy sales persona
- 📡 **Streaming responses** — Real-time SSE streaming for instant feedback
- 💬 **Conversation memory** — Remembers context within and across sessions

### Product Discovery

- 🔍 **Semantic search** — "Laptop cho sinh viên IT dưới 20 triệu" → finds the right products
- 📊 **Side-by-side comparison** — Compare up to 4 products with AI trade-off analysis
- 🏷️ **Live promotions** — Active deals surfaced contextually during conversation
- 🛒 **Cart management** — Add/remove products via chat or UI

### Voice Chat

- 🎤 **Voice input** — Speak in Vietnamese, agent understands and responds
- 🔊 **Voice output** — AI responses played back as natural speech
- 📝 **Live transcript** — Editable transcript for correction if needed

### Data Pipeline

- 🔄 **Automated sync** — Daily product catalog updates via n8n workflows
- 💰 **Price monitoring** — 6-hourly price change detection
- 📦 **Stock tracking** — Real-time availability updates

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **Python** ≥ 3.11
- **Docker** & Docker Compose
- **OpenAI API Key**
- **Agora App ID** (for voice features)

### 1. Clone the repository

```bash
git clone https://github.com/l3vu0ng/PhongVu-AI-Sales-Agent.git
cd PhongVu-AI-Sales-Agent
```

### 2. Start infrastructure services

```bash
docker compose up -d  # PostgreSQL, Redis, Qdrant
```

### 3. Setup Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
# Configure environment
cp .env.example .env
# Edit .env with your API keys (OPENAI_API_KEY, etc.)
# Seed database with product data
python scripts/seed_data.py
# Build vector index
python scripts/build_index.py
# Start the server
uvicorn app.main:app --reload --port 8000
```

### 4. Setup Frontend

```bash
cd frontend
npm install
# Configure environment
cp .env.example .env.local
# Edit .env.local with backend URL, Agora credentials
# Start development server
npm run dev
```

### 5. Open in browser

```
http://localhost:3000
```

---

## 📁 Project Structure

```
PhongVu-AI-Sales-Agent/
├── frontend/                    # Next.js application
│   ├── src/
│   │   ├── app/                 # App Router pages
│   │   ├── components/          # React components
│   │   │   ├── chat/            # Chat UI (panel, messages, input, voice)
│   │   │   ├── products/        # Product grid, filters, detail
│   │   │   ├── cart/            # Cart drawer, items
│   │   │   └── ui/              # Shared design primitives
│   │   ├── hooks/               # Custom hooks (useChat, useVoice, useCart)
│   │   └── lib/                 # API client, utilities
│   └── public/                  # Static assets
│
├── backend/                     # Python FastAPI application
│   ├── app/
│   │   ├── agent/               # AI agent engine, router, tools, prompts
│   │   ├── rag/                 # RAG pipeline (embedder, indexer, retriever)
│   │   ├── api/                 # REST endpoints (chat, products, cart, voice)
│   │   ├── models/              # SQLAlchemy models
│   │   ├── schemas/             # Pydantic schemas
│   │   └── db/                  # Database connections
│   ├── scripts/                 # Seed data, build index, scraping
│   └── tests/                   # Test suite
│
├── data/                        # Mock product data (JSON)
├── infra/                       # Docker, AWS deployment configs
├── n8n/                         # Workflow export files
├── docs/                        # Documentation
│   ├── prds/                    # Product Requirements Documents
│   │   └── 2026-07-03-phongvu-ai-sales-agent-prd.md  # Vietnamese hackathon PRD
│   └── superpowers/             # Design specifications
│       └── specs/
│           └── 2026-07-03-phongvu-ai-sales-agent-design.md  # English design spec
└── README.md                    # This file
```

---

## 🧪 Running Tests

```bash
# Backend tests
cd backend
pytest
# Frontend build check
cd frontend
npm run build
npm run lint
```

---

## 🌐 Deployment (AWS)

The project deploys on AWS using the $1,000 hackathon credits:

| Service     | AWS Resource           | Purpose                        |
| ----------- | ---------------------- | ------------------------------ |
| Backend API | ECS Fargate            | Containerized FastAPI          |
| Frontend    | S3 + CloudFront        | Static site hosting + CDN      |
| Database    | RDS PostgreSQL         | Product catalog, conversations |
| Cache       | ElastiCache Redis      | Session memory, chat history   |
| Vector DB   | ECS (Qdrant container) | Semantic search                |

---

## 🤝 Sponsor Credits

This project leverages hackathon sponsor credits:

| Sponsor     | Credits                  | Usage                                      |
| ----------- | ------------------------ | ------------------------------------------ |
| AWS         | $1,000                   | Infrastructure (ECS, RDS, ElastiCache, S3) |
| OpenAI      | $150 + ChatGPT Plus      | GPT-4o, GPT-4o-mini, Embeddings            |
| Agora       | 10,000 min + 300 credits | Voice AI (RTC + ConvoAI)                   |
| n8n         | 1 month Cloud Pro        | Data pipeline orchestration                |
| Bright Data | $100                     | Web scraping for product data              |
| Apify       | $25                      | Backup scraping                            |
| Langfuse    | $14.99                   | LLM observability                          |

---

## 📄 License

This project was built for the Phong Vu Retail Track Hackathon.
---

<p align="center">
  Built with ❤️ by <strong>Thai Tran Le</strong> & <strong>Vuong Vo Le</strong>
</p>
