from sqlalchemy.orm import DeclarativeBase, relationship, sessionmaker
from sqlalchemy import create_engine, Column, DateTime, ForeignKey, Integer, JSON, String, inspect, text
from datetime import datetime
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./skill_gap.db")

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    quiz_sessions = relationship("QuizSession", back_populates="user")
    interview_sessions = relationship("InterviewSession", back_populates="user")
    learning_path_sessions = relationship("LearningPathSession", back_populates="user")


class QuizSession(Base):
    __tablename__ = "quiz_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    job_description = Column(String)
    questions = Column(JSON)
    user_answers = Column(JSON, nullable=True)
    score = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="quiz_sessions")

class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    job_description = Column(String)
    history = Column(JSON) # List of dicts: {"role": "user/assistant", "content": "..."}
    status = Column(String, default="active") # active, completed
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="interview_sessions")

class LearningPathSession(Base):
    __tablename__ = "learning_path_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    target_jd = Column(String)
    resume_gaps = Column(String)
    quiz_weak_areas = Column(String)
    interview_feedback = Column(String)
    available_weeks = Column(Integer, default=8)
    roadmap = Column(JSON)
    completed_topics = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="learning_path_sessions")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _ensure_sqlite_column(table_name: str, column_name: str, column_sql: str):
    with engine.begin() as connection:
        inspector = inspect(connection)
        existing_tables = set(inspector.get_table_names())
        if table_name not in existing_tables:
            return

        existing_columns = {column["name"] for column in inspector.get_columns(table_name)}
        if column_name not in existing_columns:
            connection.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {column_sql}"))


def _ensure_sqlite_index(index_name: str, table_name: str, column_name: str):
    with engine.begin() as connection:
        connection.execute(text(f"CREATE INDEX IF NOT EXISTS {index_name} ON {table_name} ({column_name})"))

def init_db():
    Base.metadata.create_all(bind=engine)
    _ensure_sqlite_column("quiz_sessions", "user_id", "user_id INTEGER")
    _ensure_sqlite_column("interview_sessions", "user_id", "user_id INTEGER")
    _ensure_sqlite_column("learning_path_sessions", "user_id", "user_id INTEGER")
    _ensure_sqlite_index("ix_quiz_sessions_user_id", "quiz_sessions", "user_id")
    _ensure_sqlite_index("ix_interview_sessions_user_id", "interview_sessions", "user_id")
    _ensure_sqlite_index("ix_learning_path_sessions_user_id", "learning_path_sessions", "user_id")
