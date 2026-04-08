# AI Skill Gap Analyzer

A full-stack application that leverages AI to help job seekers and recruiters. It analyzes resumes against job descriptions, generates tailored technical quizzes, conducts AI-driven mock interviews, and creates personalized learning plans using the Groq API (Llama 3.3).

## Features

*   **Resume Gap Analysis**: Upload a PDF resume and a Job Description (JD) to get a detailed analysis including match percentage, missing skills, and recommendations.
*   **AI-Generated Quizzes**: Generates 20 technical Multiple Choice Questions (MCQs) specific to the Job Description to test candidates.
*   **Interactive Quizzes**: Take the quiz and get instant feedback with a score.
*   **AI Interviewer**: A role-specific mock interview session based on the provided Job Description.
*   **Learning Path Generator**: Builds a week-by-week roadmap from the target JD and optional assessment context.

## Tech Stack

*   **Backend**: FastAPI (Python)
*   **Database**: SQLite (SQLAlchemy)
*   **AI Engine**: Groq API (Llama-3.3-70b-versatile)
*   **Frontend**: React + Vite
*   **Styling & UI**: Tailwind CSS, Framer Motion, Recharts, React Three Fiber
*   **PDF Processing**: pypdf

## Prerequisites

*   Python 3.8+
*   Node.js 18+
*   A [Groq API Key](https://console.groq.com/)

## Installation

1.  **Clone the repository** (if applicable) or navigate to the project directory.

2.  **Install Backend Dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

3.  **Install Frontend Dependencies**:
    ```bash
    cd frontend
    npm install
    ```

4.  **Environment Setup**:
    Create a `.env` file in the root directory (or `backend/.env`) and add your Groq API key:
    ```env
    GROQ_API_KEY=your_groq_api_key_here
    ```

## Running the Application

### Development

1.  Start the FastAPI server from the project root:
    ```bash
    uvicorn backend.app:app --reload
    ```

2.  In a second terminal, start the Vite frontend:
    ```bash
    cd frontend
    npm run dev
    ```

3.  Open your browser and navigate to:
    ```
    http://localhost:5173
    ```

### Production-like local run

1.  Build the frontend:
    ```bash
    cd frontend
    npm run build
    ```

2.  Start FastAPI from the project root:
    ```bash
    uvicorn backend.app:app --host 127.0.0.1 --port 8000
    ```

3.  Open:
    ```
    http://localhost:8000
    ```

## Usage Guide

1.  **Resume Analysis**:
    *   Enter the Job Description in the text area.
    *   Upload your Resume (PDF format).
    *   Click "Analyze Resume" to view the gap analysis.

2.  **Take Quiz**:
    *   Enter the Job Description.
    *   Click "Generate Quiz".
    *   Answer the 20 MCQs and click "Submit Quiz" to see your score.

3.  **AI Interview**:
    *   Enter the Job Description.
    *   Click "Start Interview".
    *   Chat with the AI interviewer to practice for the role.

## Project Structure

```
├── backend/
│   ├── app.py           # Main FastAPI application and endpoints
│   ├── database.py      # Database connection and models
│   ├── groq_utils.py    # AI logic and response normalization
│   └── ...
├── frontend/
│   ├── src/             # React pages, components, and API client
│   ├── public/          # Static frontend assets
│   └── package.json
│   └── ...
├── requirements.txt
└── README.md
```

## API Endpoints

*   `POST /api/analyze-resume`: Analyze resume gap.
*   `POST /api/generate-quiz`: Create a new quiz session.
*   `POST /api/submit-quiz`: Submit answers and get score.
*   `POST /api/start-interview`: Initialize an interview session.
*   `POST /api/interview-chat`: Send messages to the AI interviewer.
*   `POST /api/end-interview`: End the interview and generate a feedback report.
*   `POST /api/learning-path`: Create a personalized learning path.
*   `POST /api/learning-path/progress`: Save completed topics for a roadmap session.
# AI-Skill-Gap-Analyzer
