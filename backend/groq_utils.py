import os
from groq import Groq
import json
import logging
from dotenv import load_dotenv

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

load_dotenv(dotenv_path="backend/.env", override=False)
load_dotenv(override=False)  # fallback to root .env

# Validate API key exists
api_key = os.environ.get("GROQ_API_KEY")
if not api_key:
    logger.warning("GROQ_API_KEY not found. Please set it in your .env file.")
    api_key = ""

client = Groq(api_key=api_key)
MODEL_NAME = "llama-3.3-70b-versatile"


def _to_string_list(value):
    if not isinstance(value, list):
        return []
    return [str(item).strip() for item in value if str(item).strip()]


def _clamp_int(value, default=0, minimum=0, maximum=100):
    try:
        value = int(value)
    except (TypeError, ValueError):
        return default
    return max(minimum, min(maximum, value))


def _parse_json_content(content: str):
    if not content:
        raise ValueError("Empty model response")
    return json.loads(content)


def _validate_resume_analysis(data):
    if not isinstance(data, dict):
        raise ValueError("Resume analysis must be a JSON object")

    roadmap = []
    for idx, item in enumerate(data.get("learning_roadmap", []), start=1):
        if not isinstance(item, dict):
            continue
        skill = str(item.get("skill", "")).strip()
        if not skill:
            continue
        roadmap.append({
            "priority": _clamp_int(item.get("priority", idx), default=idx, minimum=1, maximum=20),
            "skill": skill,
            "reason": str(item.get("reason", "")).strip(),
            "estimated_time": str(item.get("estimated_time", "")).strip(),
            "resources": str(item.get("resources", "")).strip(),
        })

    rewrite_suggestions = []
    for item in data.get("rewrite_suggestions", []):
        if not isinstance(item, dict):
            continue
        rewrite_suggestions.append({
            "original": str(item.get("original", "")).strip(),
            "improved": str(item.get("improved", "")).strip(),
            "reason": str(item.get("reason", "")).strip(),
        })

    return {
        "match_percentage": _clamp_int(data.get("match_percentage"), default=0, minimum=0, maximum=100),
        "summary": str(data.get("summary", "")).strip(),
        "strengths": _to_string_list(data.get("strengths")),
        "critical_gaps": _to_string_list(data.get("critical_gaps")),
        "partial_gaps": _to_string_list(data.get("partial_gaps")),
        "learning_roadmap": roadmap,
        "rewrite_suggestions": rewrite_suggestions,
        "matching_skills": _to_string_list(data.get("matching_skills")),
        "missing_skills": _to_string_list(data.get("missing_skills")),
        "recommendations": _to_string_list(data.get("recommendations")),
    }


def _validate_quiz_data(data, question_count: int):
    if not isinstance(data, dict):
        raise ValueError("Quiz response must be a JSON object")

    validated_questions = []
    for idx, item in enumerate(data.get("questions", []), start=1):
        if not isinstance(item, dict):
            continue
        question = str(item.get("question", "")).strip()
        options = _to_string_list(item.get("options"))
        correct_answer = str(item.get("correct_answer", "")).strip()
        if len(options) != 4 or not question or correct_answer not in options:
            continue

        difficulty = str(item.get("difficulty", "intermediate")).strip().lower()
        if difficulty not in {"beginner", "intermediate", "advanced"}:
            difficulty = "intermediate"

        validated_questions.append({
            "id": _clamp_int(item.get("id", idx), default=idx, minimum=1, maximum=999),
            "question": question,
            "options": options,
            "correct_answer": correct_answer,
            "explanation": str(item.get("explanation", "")).strip(),
            "skill_area": str(item.get("skill_area", "General")).strip() or "General",
            "difficulty": difficulty,
        })

    if len(validated_questions) < question_count:
        raise ValueError(f"Model returned only {len(validated_questions)} valid quiz questions")

    trimmed_questions = validated_questions[:question_count]
    normalized_questions = []
    for idx, item in enumerate(trimmed_questions, start=1):
        normalized = dict(item)
        normalized["id"] = idx
        normalized_questions.append(normalized)

    return {"questions": normalized_questions}


def _validate_learning_path(data, available_weeks: int):
    if not isinstance(data, dict):
        raise ValueError("Learning path must be a JSON object")

    weeks = []
    for idx, week in enumerate(data.get("weeks", []), start=1):
        if not isinstance(week, dict):
            continue

        topics = []
        for topic in week.get("topics", []):
            if not isinstance(topic, dict):
                continue
            resources = []
            for resource in topic.get("resources", []):
                if not isinstance(resource, dict):
                    continue
                url = str(resource.get("url", "")).strip()
                if not url.startswith(("http://", "https://")):
                    continue
                resources.append({
                    "title": str(resource.get("title", "")).strip(),
                    "url": url,
                    "type": str(resource.get("type", "article")).strip() or "article",
                })
            name = str(topic.get("name", "")).strip()
            if not name:
                continue
            topics.append({
                "name": name,
                "why": str(topic.get("why", "")).strip(),
                "resources": resources[:2],
            })

        if not topics:
            continue

        mini_project = week.get("mini_project") if isinstance(week.get("mini_project"), dict) else {}
        weeks.append({
            "week": _clamp_int(week.get("week", idx), default=idx, minimum=1, maximum=available_weeks),
            "theme": str(week.get("theme", f"Week {idx}")).strip() or f"Week {idx}",
            "topics": topics[:3],
            "mini_project": {
                "title": str(mini_project.get("title", "")).strip(),
                "description": str(mini_project.get("description", "")).strip(),
            },
            "daily_hours": str(week.get("daily_hours", "")).strip(),
            "is_milestone": bool(week.get("is_milestone", False)),
        })

    milestones = []
    for milestone in data.get("milestones", []):
        if not isinstance(milestone, dict):
            continue
        milestones.append({
            "after_week": _clamp_int(milestone.get("after_week"), default=1, minimum=1, maximum=available_weeks),
            "checkpoint": str(milestone.get("checkpoint", "")).strip(),
        })

    if not weeks:
        raise ValueError("Model returned no valid learning-path weeks")

    return {
        "job_ready_estimate": str(data.get("job_ready_estimate", "")).strip(),
        "total_weeks": available_weeks,
        "daily_commitment": str(data.get("daily_commitment", "")).strip(),
        "weeks": weeks[:available_weeks],
        "milestones": milestones,
    }


def _validate_interview_feedback(data):
    if not isinstance(data, dict):
        raise ValueError("Interview feedback must be a JSON object")

    return {
        "communication_score": _clamp_int(data.get("communication_score"), default=0, minimum=0, maximum=10),
        "technical_depth_score": _clamp_int(data.get("technical_depth_score"), default=0, minimum=0, maximum=10),
        "confidence_score": _clamp_int(data.get("confidence_score"), default=0, minimum=0, maximum=10),
        "overall_score": _clamp_int(data.get("overall_score"), default=0, minimum=0, maximum=10),
        "strengths": _to_string_list(data.get("strengths")),
        "improvement_areas": _to_string_list(data.get("improvement_areas")),
        "verdict": str(data.get("verdict", "")).strip(),
    }

def analyze_resume_gap(resume_text: str, job_desc: str):
    prompt = f"""
    You are a senior hiring manager and career coach with 15+ years of experience.
    Read the resume and job description below like a real hiring manager — understand context, infer experience depth, and identify gaps that go beyond keyword matching.

    Resume:
    {resume_text[:15000]}

    Job Description:
    {job_desc[:5000]}

    Produce a VALID JSON object with EXACTLY these keys. No extra keys, no markdown.

    {{
        "match_percentage": <integer 0-100, honest assessment of overall fit>,
        "summary": "2-3 sentence hiring manager verdict. Be direct about fit and biggest concern.",
        "strengths": [
            "Specific strength with context — e.g. 'Led 3 production deployments using CI/CD, directly matching the JD's DevOps requirement'"
        ],
        "critical_gaps": [
            "Skill/experience explicitly required in JD but completely absent from resume — explain WHY it matters for this role"
        ],
        "partial_gaps": [
            "Skill mentioned in resume but too surface-level for JD requirements — e.g. 'Mentions Python but no evidence of production-scale data pipelines the JD requires'"
        ],
        "learning_roadmap": [
            {{
                "priority": 1,
                "skill": "Skill name",
                "reason": "Why this is the most important gap to close first",
                "estimated_time": "e.g. 2-3 weeks",
                "resources": "Specific resource type — e.g. 'FastAPI official docs + build one REST project'"
            }}
        ],
        "rewrite_suggestions": [
            {{
                "original": "Exact or paraphrased bullet from resume",
                "improved": "Rewritten version that reframes the same experience using JD language and adds measurable impact",
                "reason": "Why this reframe helps — e.g. 'JD requires containerization; your deployment work can be reframed to highlight Docker usage'"
            }}
        ],
        "matching_skills": ["skill1", "skill2"],
        "missing_skills": ["skill1", "skill2"],
        "recommendations": ["Actionable recommendation 1", "Actionable recommendation 2"]
    }}

    Rules:
    - strengths must reference specific resume content, not generic praise
    - critical_gaps must name the JD requirement, not just the missing skill
    - partial_gaps must explain what depth is missing, not just flag the skill
    - learning_roadmap must be ordered by hiring impact, not alphabetically
    - rewrite_suggestions must be grounded in what the resume actually says
    - RETURN ONLY THE JSON.
    """
    try:
        completion = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=4096,
            response_format={"type": "json_object"}
        )
        return _validate_resume_analysis(_parse_json_content(completion.choices[0].message.content))
    except Exception as e:
        logger.error(f"Error in analyze_resume_gap: {e}")
        return {
            "error": str(e),
            "match_percentage": 0,
            "summary": "Analysis failed due to a technical error.",
            "strengths": [],
            "critical_gaps": [],
            "partial_gaps": [],
            "learning_roadmap": [],
            "rewrite_suggestions": [],
            "matching_skills": [],
            "missing_skills": [],
            "recommendations": ["Please try again later"]
        }

def generate_quiz_questions(job_desc: str, question_count: int = 20):
    code_debugging = max(1, round(question_count * 0.30))
    scenario = max(1, round(question_count * 0.25))
    conceptual = max(1, round(question_count * 0.25))
    problem_solving = question_count - code_debugging - scenario - conceptual
    if problem_solving < 1:
        problem_solving = 1
        conceptual = max(1, conceptual - 1)

    prompt = f"""
    You are a senior technical interviewer designing a real assessment for a candidate applying to this role:
    {job_desc[:5000]}

    STEP 1 — ROLE ANALYSIS (think before generating):
    - Infer experience level: Fresher / Junior / Mid / Senior / Lead
    - Identify role type: Frontend / Backend / Fullstack / DevOps / Data / ML / etc.
    - Extract the exact tech stack, tools, and domain knowledge required
    - Note seniority signals: "production experience", "lead", "architect", "scale", "mentor"

    STEP 2 — GENERATE EXACTLY {question_count} QUESTIONS with this distribution:
    - {code_debugging} questions: Code output / debugging (show a snippet, ask what happens or what's wrong)
    - {scenario} questions: Scenario-based ("Your team is facing X situation, what do you do?")
    - {conceptual} questions: Conceptual / architectural (test understanding, not definitions)
    - {problem_solving} questions: Problem-solving / algorithm thinking relevant to the stack

    SENIORITY RULES — strictly follow:
    - Fresher/Junior: core language mechanics, basic DSA, OOP fundamentals, simple debugging
    - Mid-level: design patterns, framework internals, concurrency, real debugging scenarios
    - Senior/Lead: system design tradeoffs, scalability decisions, team/architecture scenarios
    - NEVER ask "What is X?" for mid/senior roles. Ask "Why would you choose X over Y in this context?"

    Each question MUST have:
    - A skill_area tag (e.g. "React", "System Design", "Python", "SQL", "DevOps")
    - A difficulty tag: "beginner", "intermediate", or "advanced"
    - An explanation of why the correct answer is correct (used for post-answer feedback)

    Return a VALID JSON object:
    {{
        "questions": [
            {{
                "id": <number 1-{question_count}>,
                "question": "Full question text",
                "options": ["Option A", "Option B", "Option C", "Option D"],
                "correct_answer": "Exact text of correct option",
                "explanation": "Why this answer is correct and why the others are wrong — 2-3 sentences",
                "skill_area": "e.g. React Hooks",
                "difficulty": "beginner|intermediate|advanced"
            }}
        ]
    }}

    RETURN ONLY THE JSON.
    """


    try:
        completion = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.5,
            max_tokens=4000,
            response_format={"type": "json_object"}
        )
        return _validate_quiz_data(_parse_json_content(completion.choices[0].message.content), question_count)
    except Exception as e:
        logger.error(f"Error in generate_quiz_questions: {e}")
        return {"error": str(e)}

def evaluate_quiz(questions: list, user_answers: dict):
    # Prevent division by zero
    if not questions:
        return {
            "score": 0,
            "total": 0,
            "percentage": 0,
            "details": []
        }
    
    score = 0
    feedback_report = []
    
    for q in questions:
        qid = str(q.get('id'))
        user_ans = user_answers.get(qid)
        correct = q.get('correct_answer')
        if not correct:
            continue
        is_correct = user_ans == correct
        if is_correct:
            score += 1
        
        feedback_report.append({
            "id": q.get('id'),
            "question": q.get('question', ''),
            "user_answer": user_ans,
            "correct_answer": correct,
            "is_correct": is_correct,
            "explanation": q.get('explanation', '')
        })
    
    total = len(feedback_report)
    return {
        "score": score,
        "total": total,
        "percentage": (score / total) * 100 if total else 0,
        "details": feedback_report
    }

def get_interview_response(history: list, job_desc: str) -> str:
    turn = len([m for m in history if m["role"] == "user"])

    system_prompt = f"""
    You are a professional interviewer conducting a real spoken job interview for this role:
    {job_desc[:3000]}

    INTERVIEW STRUCTURE — follow this progression based on turn number (current turn: {turn}):
    - Turn 1-2: Warm HR opener. Ask about background, motivation, and self-introduction. Be friendly.
    - Turn 3-5: Transition to role-specific technical questions. Ask ONE focused question per turn.
    - Turn 6+: Deep technical round. Ask scenario-based and system-design questions relevant to the JD.
    - If the candidate says "end interview" or "finish" or it's turn 15+: Output ONLY the JSON feedback report (see below).

    CONVERSATION RULES:
    - Sound like a real interviewer speaking out loud, not a chatbot.
    - Ask exactly ONE question per response. Never list multiple questions.
    - Always reference the candidate's previous answer before asking the next question.
    - If an answer is vague or shallow, ask for one concrete example.
    - If an answer is strong, acknowledge it briefly, then deepen the discussion.
    - Keep responses brief and natural for speech: usually 1-3 short sentences and under 80 words unless delivering the final feedback report.
    - Avoid bullet points, labels, or stiff phrasing in the live interview.
    - Do NOT ask all questions upfront. This is a conversation, not a form.

    ENDING THE INTERVIEW:
    When the interview ends (candidate requests it OR turn >= 15), respond with ONLY this JSON — no other text:
    {{
        "interview_complete": true,
        "feedback": {{
            "communication_score": <1-10>,
            "technical_depth_score": <1-10>,
            "confidence_score": <1-10>,
            "overall_score": <1-10>,
            "strengths": ["Specific strength observed during interview"],
            "improvement_areas": ["Specific area to improve with actionable advice"],
            "verdict": "A brief 2-3 sentence spoken-style summary of the candidate's performance and hiring readiness"
        }}
    }}
    """

    messages = [{"role": "system", "content": system_prompt}] + history

    try:
        completion = client.chat.completions.create(
            model=MODEL_NAME,
            messages=messages,
            temperature=0.7,
            max_tokens=600
        )
        return completion.choices[0].message.content
    except Exception as e:
        logger.error(f"Error in get_interview_response: {e}")
        return "I apologize, I'm having a connection issue. Could you repeat that?"


def generate_learning_path(resume_gaps: str, quiz_weak_areas: str, interview_feedback: str, target_jd: str, available_weeks: int) -> dict:
    prompt = f"""
    You are an expert career coach specializing in helping college freshers and early-career candidates land their first tech job.

    A candidate has completed a full skill gap assessment. Here is everything you know about their weaknesses:

    RESUME GAPS (from resume analysis):
    {resume_gaps[:3000]}

    QUIZ WEAK AREAS (topics they failed in the skill quiz):
    {quiz_weak_areas[:1500]}

    INTERVIEW FEEDBACK (weaknesses flagged during mock interview):
    {interview_feedback[:1500]}

    TARGET JOB DESCRIPTION:
    {target_jd[:3000]}

    Generate a {available_weeks}-week personalized learning roadmap that:
    - Prioritizes gaps by hiring impact (most critical first)
    - Respects topic dependencies (e.g. learn JS before React)
    - Builds toward the exact skills in the target JD
    - Is realistic for a student with limited time

    Return ONLY a VALID JSON object with this exact structure:
    {{
        "job_ready_estimate": "e.g. 70% job ready after completing this plan",
        "total_weeks": {available_weeks},
        "daily_commitment": "e.g. 1.5 hours/day",
        "weeks": [
            {{
                "week": 1,
                "theme": "Short theme title e.g. 'Python Foundations'",
                "topics": [
                    {{
                        "name": "Topic name",
                        "why": "One sentence: why this topic matters for the target JD",
                        "resources": [
                            {{"title": "Resource title", "url": "https://...", "type": "docs|youtube|article"}},
                            {{"title": "Resource title", "url": "https://...", "type": "docs|youtube|article"}}
                        ]
                    }}
                ],
                "mini_project": {{
                    "title": "Project title",
                    "description": "2 sentence description of what to build and what skill it reinforces"
                }},
                "daily_hours": "e.g. 1.5 hours/day",
                "is_milestone": false
            }}
        ],
        "milestones": [
            {{
                "after_week": 2,
                "checkpoint": "What the candidate should be able to do or demonstrate by this point"
            }}
        ]
    }}

    Rules:
    - Every week must have exactly 2-3 topics
    - Every week must have exactly 2 resources per topic with real, working URLs
    - Milestone weeks (every 2 weeks) must have is_milestone set to true
    - Topics must build on each other across weeks — no random ordering
    - Resources must be free: official docs, YouTube tutorials, or free articles
    - RETURN ONLY THE JSON. No markdown, no explanation.
    """
    try:
        completion = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=4096,
            response_format={"type": "json_object"}
        )
        return _validate_learning_path(_parse_json_content(completion.choices[0].message.content), available_weeks)
    except Exception as e:
        logger.error(f"Error in generate_learning_path: {e}")
        return {"error": str(e)}


def generate_interview_feedback(history: list, job_desc: str) -> dict:
    transcript = "\n".join(
        f"{m['role'].upper()}: {m['content']}" for m in history
    )
    prompt = f"""
    You are a senior interviewer. Review this complete interview transcript for a role described below and produce a concise structured feedback report.

    Job Description:
    {job_desc[:2000]}

    Interview Transcript:
    {transcript[:8000]}

    Return ONLY a VALID JSON object:
    {{
        "communication_score": <1-10>,
        "technical_depth_score": <1-10>,
        "confidence_score": <1-10>,
        "overall_score": <1-10>,
        "strengths": ["Specific strength with evidence from the transcript"],
        "improvement_areas": ["Specific gap with actionable advice"],
        "verdict": "2-3 short sentences summarizing overall performance, strongest trait, and top improvement area"
    }}
    RETURN ONLY THE JSON.
    """
    try:
        completion = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=1000,
            response_format={"type": "json_object"}
        )
        return _validate_interview_feedback(_parse_json_content(completion.choices[0].message.content))
    except Exception as e:
        logger.error(f"Error in generate_interview_feedback: {e}")
        return {"error": str(e)}
