# 🚀 BriefReady – AI Requirements Intelligence

> Turn vague client requests into actionable project briefs.

BriefReady is an AI-powered requirements workspace designed to
help developers, startups and project managers understand client
requirements before development begins.

## 🌐 Live Demo

- Frontend: https://briefready-frontend-eta.vercel.app/
- Backend: https://briefready-backend-pi.vercel.app/

## 🎯 Problem Statement

Unclear client requirements often lead to:

- Project delays
- Scope creep
- Miscommunication
- Conflicting requirements
- Budget overruns
- Unnecessary rework

## 💡 Our Solution

BriefReady uses Generative AI to analyze client requests,
identify missing information, validate clarifications and
generate structured project briefs and development plans.

## ✨ Key Features

### 1. AI Request Analyzer
Extracts requirements from natural language client requests.

### 2. Project Readiness Score
Estimates requirement completeness and project readiness.

### 3. Contradiction Detection
Identifies potentially conflicting requirements.

### 4. Smart Clarification
Generates targeted questions to resolve missing information.

### 5. AI Answer Validation
Validates client responses and updates requirement coverage.

### 6. Scope Change Detector
Compares original and revised requests to identify:
- Added requirements
- Removed requirements
- Modified requirements
- Unchanged requirements
- Potential project impact

### 7. Project Brief Generator
Generates structured project documentation including:
- Requirements
- Excluded features
- Budget
- Timeline
- Risks
- Deliverables

### 8. Intelligent Development Planner
Generates:
- Development tasks
- Priority levels
- Estimated durations
- Project milestones
- Risk mitigation suggestions

### 9. PDF Export
Download generated project briefs as PDF documents.

## 🛠️ Technology Stack

| Technology | Purpose |
|------------|---------|
| React.js | Frontend |
| Vite | Build Tool |
| JavaScript | Programming Language |
| CSS | User Interface |
| Node.js | Backend Runtime |
| Express.js | REST API |
| Google Gemini AI | AI Intelligence |
| Zod | Data Validation |
| jsPDF | PDF Generation |
| Vercel | Cloud Deployment |
| GitHub | Version Control |

## 🏗️ System Architecture

Client Request
      ↓
React + Vite Frontend
      ↓
Express.js Backend
      ↓
Google Gemini AI
      ↓
Requirements Analysis
      ↓
Clarification Validation
      ↓
Project Brief & Development Planner
      ↓
PDF Export

## 📂 Project Structure

BriefReady/
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend-app/
│   ├── server.js
│   └── package.json
│
├── .gitignore
└── README.md

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | / | Backend Health Check |
| POST | /api/analyze | Analyze Request |
| POST | /api/validate-clarification | Validate Answers |
| POST | /api/generate-brief | Generate Brief |
| POST | /api/compare-scope | Compare Scope |

## ⚙️ Local Installation

### Prerequisites

- Node.js
- npm
- Google Gemini API Key

### Clone Repository

git clone https://github.com/ishikasaxena55/BriefReady.git

cd BriefReady

### Backend Setup

cd backend-app

npm install

Create a .env file inside backend-app:

GEMINI_API_KEY=your_api_key

npm start

### Frontend Setup

Open a new terminal from the project root.

cd frontend

npm install

npm run dev

### Frontend Environment Variable

Create a .env file inside frontend:

VITE_API_URL=http://localhost:5000

## 🔒 Security

- API keys are stored in backend environment variables.
- Sensitive credentials should never be committed.
- AI-generated outputs should be reviewed before implementation.

## 🚀 Future Enhancements

- Multi-user collaboration
- Project history and database integration
- Jira and GitHub integration
- Advanced requirement traceability
- Team-based project management
- Cost and resource estimation

## 🌍 Target Users

- Software Developers
- Project Managers
- Startups
- Business Analysts
- Freelancers
- Software Development Teams

## 🏆 Hackathon Project

Developed for Quantumard National Hackathon 2027.

**Team Name:** CodeNova

**Project Name:** BriefReady

**Domain:** Artificial Intelligence & Software Engineering

## 📜 Disclaimer

AI-generated recommendations, readiness scores and development
estimates are preliminary and should be validated by humans.

---

⭐ If you like this project, consider giving it a star.
