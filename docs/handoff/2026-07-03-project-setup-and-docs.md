# Handoff Document: Phong Vu AI Sales Agent

**Date**: 2026-07-03  
**Next Session Focus**: Begin implementation from Phase 0 (Product/Data Contract)

---

## Summary of Current Progress

This session focused on **project documentation setup and structure review**. Key tasks completed:

1. **Organized existing docs** and created new ones
2. **Verified solution alignment** with user requirements
3. **Created comprehensive workflow, tool calling, and data handling docs**

---

## Key Artifacts (Reference Only)

All existing artifacts are in the `docs/` directory - **do NOT duplicate content**.

| Artifact          | Path                                                                                                                                                                                                       | Purpose                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Project Overview  | [docs/project-overview.md](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/docs/project-overview.md)                                                                                     | Main entry point, links to all docs                           |
| PRD               | [docs/prds/01-project-overview.md](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/docs/prds/01-project_overview.md)                                                                     | Full product requirements (Vietnamese)                        |
| Design Spec       | [docs/superpowers/specs/2026-07-03-phongvu-ai-sales-agent-design.md](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/docs/superpowers/specs/2026-07-03-phongvu-ai-sales-agent-design.md) | Technical design (English)                                    |
| Tasks Breakdown   | [docs/tasks/](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/docs/tasks/)                                                                                                               | Phase-by-phase task lists                                     |
| Tool Calling Docs | [docs/tool-calling/](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/docs/tool-calling/)                                                                                                 | Tool implementations (PostgreSQL, file reading, sponsor SDKs) |
| Workflows         | [docs/workflows/](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/docs/workflows/)                                                                                                       | Full chat workflow, RAG workflow                              |
| Data Handling     | [docs/data-handling/](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/docs/data-handling/)                                                                                               | No mock data rule, file upload handling                       |

---

## Key Decisions

1. **Agent Runtime**: Self-built with FastAPI + OpenAI Python SDK (not external agent SDKs)
2. **Stack**: Next.js (frontend) + FastAPI (backend) + PostgreSQL + Qdrant + Redis
3. **No Mock Data**: All data from cloud/real sources only
4. **Only One If-Else**: Only for greeting detection; everything else to LLM
5. **Backend Integration Mode**: Still need to choose Mode A/B/C (Phase 0 task)

---

## Next Steps

Start with **Phase 0: Product/Data Contract** from [tasks/phase-0-product-data-contract.md](file:///c:/Users/ADMIN/Documents/MyProject/PhongVu-AI-Sales-Agent/docs/tasks/phase-0-product-data-contract.md):

1. Choose Backend Integration Mode (A/B/C)
2. Choose MVP category
3. Define product taxonomy
4. Define event taxonomy
5. Create offline eval seed set

Then proceed to Phase 1: Foundation (Backend Core).

---

## Suggested Skills

For next session, invoke these skills:

- `problem-solving` (for Phase 0 decisions)
- `backend-development` (for Phase 1 backend setup)
- `python` (for backend code)
- `tdd-workflow` (for writing tests)
