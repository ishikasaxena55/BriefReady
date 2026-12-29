
# BriefReady

AI-Powered Requirements Intelligence & Project Planning Workspace

**CodeWarriors India 2026 | Round 3 Finalist**  
**Team:** CodeNova

[Live Demo](https://briefready-frontend-eta.vercel.app/) · [Source Code](https://github.com/ishikasaxena55/BriefReady)

## 1. Problem Statement

Client requests often contain unclear requirements, contradictory instructions and changing project scope. These issues make it difficult for development teams to plan tasks and estimate the impact of changes.

## 2. Our Solution

BriefReady converts unstructured client requests into structured project briefs and execution plans. It helps teams identify conflicts, clarify requirements, manage project versions and trace requirements to development tasks.

## 3. Round 3 — Three Major Improvements

### Advanced Conflict Detection Engine
- Detects contradictory requirements.
- Distinguishes current scope from future scope.
- Suggests clarification and conflict resolution.
- Supports requirement validation before planning.

### Persistent Project Workspace
- Saves and restores projects using Neon PostgreSQL.
- Maintains project version history.
- Compares saved versions to identify requirement changes.

### Requirement-to-Task Traceability
- Maps requirements to development tasks.
- Organizes tasks into milestones.
- Provides acceptance criteria.
- Helps identify tasks affected by requirement changes.

## 4. Core Features

- AI Request Analyzer
- Cloud Project Workspace
- Project Brief Generator
- Execution Plan Generator
- Scope Detector
- Requirement Traceability
- Impact Simulator
- PDF Export

## 5. System Architecture

Client Request  
↓  
React + Vite Frontend  
↓  
Express.js Backend  
↓  
Gemini AI + Neon PostgreSQL  
↓  
Project Brief, Execution Plan and Traceability

## 6. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| AI Engine | Gemini 2.5 Flash |
| Database | Neon PostgreSQL |
| Deployment | Vercel |
| PDF Export | jsPDF |

## 7. Example Demo Scenario

An e-commerce client requests online payment integration but also asks to exclude it from the first release.

BriefReady identifies the contradiction and suggests clarifying whether payment integration belongs to the MVP or a future release.

After clarification, the user can generate a project brief, map requirements to tasks and compare saved project versions.

## 8. Testing Checklist

- Requirement analysis
- Conflict detection and clarification
- Cloud project save and restore
- Version comparison
- Requirement-to-task mapping
- Impact simulation
- PDF export

## 9. Future Roadmap

- Multi-user collaboration
- Role-based access control
- Jira integration
- GitHub integration
- Advanced project analytics

## 10. Team CodeNova

- Team Leader: Ishika Saxena
- Team Member: Navya Gupta

## 11. Project Links

- [Live Application](https://briefready-frontend-eta.vercel.app/)
- [GitHub Repository](https://github.com/ishikasaxena55/BriefReady)

---

Built by Team CodeNova for CodeWarriors India 2026.
