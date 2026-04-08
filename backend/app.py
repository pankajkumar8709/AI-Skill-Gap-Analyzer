from fastapi import FastAPI, UploadFile, File, Form, Depends, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from pydantic import BaseModel, validator
from sqlalchemy.orm import Session
import shutil, os, tempfile
from .auth_routes import router as auth_router
from .auth_utils import get_current_user
from .database import User, get_db, init_db, QuizSession, InterviewSession, LearningPathSession
from .groq_utils import analyze_resume_gap, generate_quiz_questions, evaluate_quiz, get_interview_response, generate_interview_feedback, generate_learning_path
from pypdf import PdfReader

limiter = Limiter(key_func=get_remote_address)
app = FastAPI(title="AI Skill Gap Analyzer")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, lambda req, exc: __import__('fastapi').responses.JSONResponse(status_code=429, content={"detail": "Rate limit exceeded. Please wait before retrying."}))
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["*"])

init_db()
app.include_router(auth_router)

# -- Models --
class QuizRequest(BaseModel):
    job_description: str
    question_count: int = 20
    @validator('job_description')
    def validate_jd(cls, v):
        if not v or not v.strip(): raise ValueError('Job description cannot be empty')
        return v.strip()
    @validator('question_count')
    def validate_question_count(cls, v):
        if v < 5 or v > 30:
            raise ValueError('question_count must be between 5 and 30')
        return v

class QuizSubmitRequest(BaseModel):
    session_id: int
    answers: dict
    @validator('answers')
    def validate_answers(cls, v):
        if not isinstance(v, dict):
            raise ValueError('Answers must be an object')
        return v

class InterviewStartRequest(BaseModel):
    job_description: str
    @validator('job_description')
    def validate_jd(cls, v):
        if not v or not v.strip(): raise ValueError('Job description cannot be empty')
        if len(v) > 20000: raise ValueError('Job description too long (max 20000 chars)')
        return v.strip()

class InterviewChatRequest(BaseModel):
    session_id: int
    user_message: str
    @validator('user_message')
    def validate_msg(cls, v):
        if not v or not v.strip(): raise ValueError('Message cannot be empty')
        if len(v) > 2000: raise ValueError('Message too long (max 2000 chars)')
        return v.strip()

class LearningPathRequest(BaseModel):
    resume_gaps: str = ""
    quiz_weak_areas: str = ""
    interview_feedback: str = ""
    target_jd: str
    available_weeks: int = 8
    @validator('target_jd')
    def validate_jd(cls, v):
        if not v or not v.strip(): raise ValueError('Target job description cannot be empty')
        if len(v) > 20000: raise ValueError('Job description too long (max 20000 chars)')
        return v.strip()
    @validator('available_weeks')
    def validate_weeks(cls, v):
        if v < 2 or v > 16: raise ValueError('available_weeks must be between 2 and 16')
        return v

class ProgressUpdateRequest(BaseModel):
    session_id: int
    completed_topics: list
    @validator('completed_topics')
    def validate_topics(cls, v):
        if not isinstance(v, list):
            raise ValueError('completed_topics must be a list')
        return [str(item).strip() for item in v if str(item).strip()]


class EndInterviewRequest(BaseModel):
    session_id: int

# -- Endpoints --

@app.post("/api/analyze-resume")
@limiter.limit("10/minute")
async def analyze_resume(
    request: Request,
    job_description: str = Form(..., max_length=20000),
    resume_file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    if not resume_file.filename or not resume_file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    if resume_file.size and resume_file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size too large (max 10MB)")
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            temp_path = tmp.name
            shutil.copyfileobj(resume_file.file, tmp)
        reader = PdfReader(temp_path)
        resume_text = "".join(page.extract_text() for page in reader.pages)
        if not resume_text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from PDF")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse resume: {str(e)}")
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
    try:
        return analyze_resume_gap(resume_text, job_description)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@app.post("/api/generate-quiz")
@limiter.limit("5/minute")
def generate_quiz(request: Request, req: QuizRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        quiz_data = generate_quiz_questions(req.job_description, req.question_count)
        if "error" in quiz_data:
            raise HTTPException(status_code=500, detail=quiz_data["error"])
        db_session = QuizSession(
            user_id=current_user.id,
            job_description=req.job_description,
            questions=quiz_data.get("questions", []),
            score=0,
        )
        try:
            db.add(db_session); db.commit(); db.refresh(db_session)
        except Exception as e:
            db.rollback(); raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
        client_questions = [
            {"id": q["id"], "question": q["question"], "options": q["options"],
             "skill_area": q.get("skill_area", ""), "difficulty": q.get("difficulty", "")}
            for q in quiz_data.get("questions", []) if {"id", "question", "options"}.issubset(q.keys())
        ]
        return {"session_id": db_session.id, "questions": client_questions, "question_count": len(client_questions)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Quiz generation failed: {str(e)}")

@app.post("/api/submit-quiz")
@limiter.limit("20/minute")
def submit_quiz(request: Request, req: QuizSubmitRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        session = db.query(QuizSession).filter(
            QuizSession.id == req.session_id,
            QuizSession.user_id == current_user.id,
        ).first()
        if not session: raise HTTPException(status_code=404, detail="Session not found")
        result = evaluate_quiz(session.questions, req.answers)
        try:
            session.user_answers = req.answers; session.score = result["score"]; db.commit()
        except Exception as e:
            db.rollback(); raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Quiz evaluation failed: {str(e)}")

@app.post("/api/start-interview")
@limiter.limit("10/minute")
def start_interview(request: Request, req: InterviewStartRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        initial_message = "Hello! I'm your AI interviewer today. I've reviewed the job description. Could you please introduce yourself?"
        history = [{"role": "assistant", "content": initial_message}]
        session = InterviewSession(
            user_id=current_user.id,
            job_description=req.job_description,
            history=history,
            status="active",
        )
        try:
            db.add(session); db.commit(); db.refresh(session)
        except Exception as e:
            db.rollback(); raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
        return {"session_id": session.id, "message": initial_message}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Interview start failed: {str(e)}")

@app.post("/api/interview-chat")
@limiter.limit("30/minute")
def interview_chat(request: Request, req: InterviewChatRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        session = db.query(InterviewSession).filter(
            InterviewSession.id == req.session_id,
            InterviewSession.user_id == current_user.id,
        ).first()
        if not session: raise HTTPException(status_code=404, detail="Session not found")
        history = list(session.history)
        history.append({"role": "user", "content": req.user_message})
        try:
            ai_response = get_interview_response(history, session.job_description)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"AI response failed: {str(e)}")
        history.append({"role": "assistant", "content": ai_response})
        try:
            session.history = history; db.commit()
        except Exception as e:
            db.rollback(); raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
        return {"message": ai_response}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Interview chat failed: {str(e)}")

@app.post("/api/end-interview")
@limiter.limit("10/minute")
def end_interview(request: Request, req: EndInterviewRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        session = db.query(InterviewSession).filter(
            InterviewSession.id == req.session_id,
            InterviewSession.user_id == current_user.id,
        ).first()
        if not session: raise HTTPException(status_code=404, detail="Session not found")
        feedback = generate_interview_feedback(session.history, session.job_description)
        if "error" in feedback:
            raise HTTPException(status_code=500, detail=feedback["error"])
        try:
            session.status = "completed"; db.commit()
        except Exception as e:
            db.rollback(); raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
        return feedback
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Feedback generation failed: {str(e)}")

@app.post("/api/learning-path")
@limiter.limit("5/minute")
def create_learning_path(request: Request, req: LearningPathRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        roadmap = generate_learning_path(
            resume_gaps=req.resume_gaps, quiz_weak_areas=req.quiz_weak_areas,
            interview_feedback=req.interview_feedback, target_jd=req.target_jd,
            available_weeks=req.available_weeks
        )
        if "error" in roadmap: raise HTTPException(status_code=500, detail=roadmap["error"])
        session = LearningPathSession(
            user_id=current_user.id,
            target_jd=req.target_jd, resume_gaps=req.resume_gaps,
            quiz_weak_areas=req.quiz_weak_areas, interview_feedback=req.interview_feedback,
            available_weeks=req.available_weeks, roadmap=roadmap, completed_topics=[]
        )
        try:
            db.add(session); db.commit(); db.refresh(session)
        except Exception as e:
            db.rollback(); raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
        return {"session_id": session.id, **roadmap}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Learning path generation failed: {str(e)}")

@app.post("/api/learning-path/progress")
@limiter.limit("30/minute")
def update_progress(request: Request, req: ProgressUpdateRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        session = db.query(LearningPathSession).filter(
            LearningPathSession.id == req.session_id,
            LearningPathSession.user_id == current_user.id,
        ).first()
        if not session: raise HTTPException(status_code=404, detail="Session not found")
        try:
            session.completed_topics = req.completed_topics; db.commit()
        except Exception as e:
            db.rollback(); raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
        return {"completed": len(req.completed_topics)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Progress update failed: {str(e)}")

# Serve React build — must be LAST
app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="frontend")
