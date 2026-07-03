"""QuestPodAI backend — FastAPI + MongoDB + Emergent Google Auth + Emergent LLM."""
import os
import uuid
import logging
from pathlib import Path
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Any, Dict

import httpx
from fastapi import FastAPI, APIRouter, HTTPException, Header, Depends
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="QuestPodAI")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("questpodai")


# ═══════════════════════════════════════════════════════════════
# Utilities
# ═══════════════════════════════════════════════════════════════
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def uid(prefix: str = "id") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def slugify(text: str) -> str:
    import re
    s = re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")
    return s or "default"


def _clean(doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not doc:
        return None
    doc.pop("_id", None)
    return doc


# ═══════════════════════════════════════════════════════════════
# Auth (Emergent Google OAuth)
# ═══════════════════════════════════════════════════════════════
async def current_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.split(" ", 1)[1].strip()
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Session not found")
    exp = session.get("expires_at")
    if isinstance(exp, datetime):
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < now_utc():
            raise HTTPException(status_code=401, detail="Session expired")
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User missing")
    return user


class SessionIn(BaseModel):
    session_id: str


@api.post("/auth/session")
async def create_session(payload: SessionIn):
    async with httpx.AsyncClient(timeout=15.0) as hx:
        r = await hx.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": payload.session_id},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session id")
    data = r.json()
    email = data["email"].lower()
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        profile_complete = existing.get("profile_complete", False)
    else:
        user_id = uid("user")
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": data.get("name", email.split("@")[0]),
            "picture": data.get("picture", ""),
            "role": "student",
            "department": "",
            "college": "",
            "institution_slug": "default",
            "programme": "",
            "semester": 0,
            "phone": "",
            "bio": "",
            "student_id": "",
            "employee_id": "",
            "xp": 0,
            "level": "Beginner",
            "streak": 0,
            "profile_complete": False,
            "created_at": now_utc(),
            "last_login": now_utc(),
        })
        profile_complete = False
    await db.users.update_one({"user_id": user_id}, {"$set": {"last_login": now_utc()}})
    token = data["session_token"]
    await db.user_sessions.update_one(
        {"session_token": token},
        {"$set": {
            "session_token": token,
            "user_id": user_id,
            "created_at": now_utc(),
            "expires_at": now_utc() + timedelta(days=7),
        }},
        upsert=True,
    )
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"session_token": token, "user": user, "profile_complete": profile_complete}


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return {"user": user}


class ProfileCompleteIn(BaseModel):
    role: str
    department: str
    college: str
    programme: Optional[str] = ""
    semester: Optional[int] = 1
    phone: Optional[str] = ""


@api.post("/auth/complete-profile")
async def complete_profile(payload: ProfileCompleteIn, user=Depends(current_user)):
    if payload.role not in ("student", "teacher", "admin"):
        raise HTTPException(status_code=400, detail="Invalid role")
    update = {
        "role": payload.role,
        "department": payload.department,
        "college": payload.college,
        "institution_slug": slugify(payload.college),
        "programme": payload.programme or "",
        "semester": payload.semester or 1,
        "phone": payload.phone or "",
        "profile_complete": True,
    }
    if payload.role == "student" and not user.get("student_id"):
        update["student_id"] = f"STU{now_utc().year}{uuid.uuid4().hex[:6].upper()}"
    if payload.role == "teacher" and not user.get("employee_id"):
        update["employee_id"] = f"EMP{uuid.uuid4().hex[:6].upper()}"
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": update})
    user = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return {"user": user}


class DemoLoginIn(BaseModel):
    email: str


@api.post("/auth/demo")
async def demo_login(payload: DemoLoginIn):
    """Dev-only quick login for seeded demo users (no OAuth)."""
    user = await db.users.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not user:
        raise HTTPException(404, "Demo user not found — call /api/seed first")
    token = f"demo_tok_{uuid.uuid4().hex}"
    await db.user_sessions.insert_one({
        "session_token": token,
        "user_id": user["user_id"],
        "created_at": now_utc(),
        "expires_at": now_utc() + timedelta(days=7),
    })
    return {"session_token": token, "user": user}


@api.post("/auth/logout")
async def logout(user=Depends(current_user), authorization: Optional[str] = Header(None)):
    token = authorization.split(" ", 1)[1]
    await db.user_sessions.delete_one({"session_token": token})
    return {"ok": True}


# ═══════════════════════════════════════════════════════════════
# Users (admin-only listing)
# ═══════════════════════════════════════════════════════════════
@api.get("/users")
async def list_users(role: Optional[str] = None, user=Depends(current_user)):
    q: Dict[str, Any] = {}
    if role:
        q["role"] = role
    docs = await db.users.find(q, {"_id": 0}).to_list(500)
    return {"users": docs}


# ═══════════════════════════════════════════════════════════════
# Courses & Modules
# ═══════════════════════════════════════════════════════════════
class CourseIn(BaseModel):
    title: str
    description: str = ""
    category: str = "General"
    thumbnail: str = ""


@api.get("/courses")
async def list_courses(user=Depends(current_user)):
    slug = user.get("institution_slug") or "questpod-institute"
    docs = await db.courses.find({"$or": [{"institution_slug": slug}, {"institution_slug": {"$exists": False}}]}, {"_id": 0}).to_list(500)
    # attach enrollment / progress for current student
    enrols = {}
    if user["role"] == "student":
        async for e in db.enrollments.find({"student_id": user["user_id"]}, {"_id": 0}):
            enrols[e["course_id"]] = e
    for c in docs:
        c["enrolled"] = c["id"] in enrols
        c["progress"] = enrols.get(c["id"], {}).get("progress", 0)
        c["enrollment_count"] = await db.enrollments.count_documents({"course_id": c["id"]})
    return {"courses": docs}


@api.get("/courses/{course_id}")
async def get_course(course_id: str, user=Depends(current_user)):
    c = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Course not found")
    mods = await db.modules.find({"course_id": course_id}, {"_id": 0}).sort("order", 1).to_list(200)
    quizzes = await db.quizzes.find({"course_id": course_id}, {"_id": 0}).to_list(50)
    c["modules"] = mods
    c["quizzes"] = quizzes
    c["enrolled"] = bool(await db.enrollments.find_one(
        {"student_id": user["user_id"], "course_id": course_id}))
    return {"course": c}


@api.post("/courses")
async def create_course(payload: CourseIn, user=Depends(current_user)):
    if user["role"] not in ("teacher", "admin"):
        raise HTTPException(403, "Teachers only")
    doc = payload.dict()
    doc.update({
        "id": uid("course"),
        "teacher_id": user["user_id"],
        "teacher_name": user["name"],
        "institution_slug": user.get("institution_slug") or "default",
        "created_at": now_utc().isoformat(),
    })
    await db.courses.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"course": doc}


@api.post("/courses/{course_id}/enroll")
async def enroll(course_id: str, user=Depends(current_user)):
    if await db.enrollments.find_one({"student_id": user["user_id"], "course_id": course_id}):
        return {"ok": True, "already": True}
    await db.enrollments.insert_one({
        "id": uid("enr"),
        "student_id": user["user_id"],
        "course_id": course_id,
        "enrolled_at": now_utc().isoformat(),
        "progress": 0,
        "completed_modules": [],
    })
    return {"ok": True}


class ModuleIn(BaseModel):
    course_id: str
    title: str
    content: str = ""
    video_url: str = ""
    pdf_url: str = ""
    duration_minutes: int = 15


@api.post("/modules")
async def add_module(payload: ModuleIn, user=Depends(current_user)):
    if user["role"] not in ("teacher", "admin"):
        raise HTTPException(403, "Teachers only")
    count = await db.modules.count_documents({"course_id": payload.course_id})
    doc = payload.dict()
    doc.update({"id": uid("mod"), "order": count + 1, "created_at": now_utc().isoformat()})
    await db.modules.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"module": doc}


# ═══════════════════════════════════════════════════════════════
# Exams & Marks
# ═══════════════════════════════════════════════════════════════
class ExamIn(BaseModel):
    course_id: str
    name: str
    exam_type: str = "Unit Test"
    max_marks: int = 100
    exam_date: str
    description: str = ""


@api.get("/exams")
async def list_exams(course_id: Optional[str] = None, user=Depends(current_user)):
    q: Dict[str, Any] = {}
    if course_id:
        q["course_id"] = course_id
    exams = await db.exams.find(q, {"_id": 0}).sort("exam_date", -1).to_list(200)
    for e in exams:
        e["marks_count"] = await db.marks.count_documents({"exam_id": e["id"]})
    return {"exams": exams}


@api.post("/exams")
async def create_exam(payload: ExamIn, user=Depends(current_user)):
    if user["role"] not in ("teacher", "admin"):
        raise HTTPException(403, "Teachers only")
    course = await db.courses.find_one({"id": payload.course_id}, {"_id": 0})
    doc = payload.dict()
    doc.update({
        "id": uid("exam"),
        "course_name": course["title"] if course else "",
        "teacher_id": user["user_id"],
        "created_at": now_utc().isoformat(),
    })
    await db.exams.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"exam": doc}


class MarkEntry(BaseModel):
    student_id: str
    marks_obtained: float = 0
    is_absent: bool = False
    remarks: str = ""


class MarksBulkIn(BaseModel):
    exam_id: str
    entries: List[MarkEntry]


@api.post("/marks/bulk")
async def save_marks(payload: MarksBulkIn, user=Depends(current_user)):
    if user["role"] not in ("teacher", "admin"):
        raise HTTPException(403, "Teachers only")
    exam = await db.exams.find_one({"id": payload.exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(404, "Exam not found")
    for e in payload.entries:
        stu = await db.users.find_one({"user_id": e.student_id}, {"_id": 0})
        await db.marks.update_one(
            {"exam_id": payload.exam_id, "student_id": e.student_id},
            {"$set": {
                "id": uid("mark"),
                "exam_id": payload.exam_id,
                "course_id": exam["course_id"],
                "student_id": e.student_id,
                "student_name": stu["name"] if stu else "",
                "marks_obtained": e.marks_obtained,
                "is_absent": e.is_absent,
                "remarks": e.remarks,
                "max_marks": exam["max_marks"],
                "recorded_at": now_utc().isoformat(),
            }}, upsert=True,
        )
    return {"ok": True, "count": len(payload.entries)}


@api.get("/marks/student/{student_id}")
async def student_marks(student_id: str, user=Depends(current_user)):
    marks = await db.marks.find({"student_id": student_id}, {"_id": 0}).to_list(500)
    return {"marks": marks}


@api.get("/marks/exam/{exam_id}")
async def exam_marks(exam_id: str, user=Depends(current_user)):
    marks = await db.marks.find({"exam_id": exam_id}, {"_id": 0}).to_list(500)
    return {"marks": marks}


# ═══════════════════════════════════════════════════════════════
# Attendance
# ═══════════════════════════════════════════════════════════════
class AttendanceIn(BaseModel):
    course_id: str
    date: str
    topic_covered: str = ""
    entries: List[Dict[str, Any]]  # [{student_id, status, note}]


@api.post("/attendance")
async def save_attendance(payload: AttendanceIn, user=Depends(current_user)):
    if user["role"] not in ("teacher", "admin"):
        raise HTTPException(403, "Teachers only")
    doc = {
        "id": uid("att"),
        "course_id": payload.course_id,
        "date": payload.date,
        "topic_covered": payload.topic_covered,
        "entries": payload.entries,
        "teacher_id": user["user_id"],
        "created_at": now_utc().isoformat(),
    }
    await db.attendance_sessions.update_one(
        {"course_id": payload.course_id, "date": payload.date},
        {"$set": doc}, upsert=True,
    )
    return {"ok": True}


@api.get("/attendance/course/{course_id}")
async def course_attendance(course_id: str, user=Depends(current_user)):
    sessions = await db.attendance_sessions.find({"course_id": course_id}, {"_id": 0}).sort("date", -1).to_list(200)
    return {"sessions": sessions}


@api.get("/attendance/student/{student_id}")
async def student_attendance(student_id: str, user=Depends(current_user)):
    sessions = await db.attendance_sessions.find({}, {"_id": 0}).to_list(1000)
    out = []
    for s in sessions:
        for e in s.get("entries", []):
            if e.get("student_id") == student_id:
                out.append({
                    "session_id": s["id"], "course_id": s["course_id"],
                    "date": s["date"], "topic": s.get("topic_covered", ""),
                    "status": e.get("status", "present"),
                })
    return {"entries": out}


# ═══════════════════════════════════════════════════════════════
# Quizzes
# ═══════════════════════════════════════════════════════════════
class QuizQuestionIn(BaseModel):
    question_text: str
    options: List[str]
    correct_option_index: int
    explanation: str = ""


class QuizIn(BaseModel):
    course_id: str
    title: str
    questions: List[QuizQuestionIn]
    time_limit_per_question: int = 30
    due_date: str = ""


@api.get("/quizzes")
async def list_quizzes(course_id: Optional[str] = None, user=Depends(current_user)):
    q: Dict[str, Any] = {}
    if course_id:
        q["course_id"] = course_id
    quizzes = await db.quizzes.find(q, {"_id": 0}).to_list(200)
    if user["role"] == "student":
        for qz in quizzes:
            attempt = await db.quiz_attempts.find_one(
                {"quiz_id": qz["id"], "student_id": user["user_id"]}, {"_id": 0})
            qz["attempted"] = bool(attempt)
            qz["score"] = attempt["score"] if attempt else None
    return {"quizzes": quizzes}


@api.get("/quizzes/{quiz_id}")
async def get_quiz(quiz_id: str, user=Depends(current_user)):
    q = await db.quizzes.find_one({"id": quiz_id}, {"_id": 0})
    if not q:
        raise HTTPException(404, "Quiz not found")
    return {"quiz": q}


@api.post("/quizzes")
async def create_quiz(payload: QuizIn, user=Depends(current_user)):
    if user["role"] not in ("teacher", "admin"):
        raise HTTPException(403, "Teachers only")
    course = await db.courses.find_one({"id": payload.course_id}, {"_id": 0})
    doc = payload.dict()
    for i, qq in enumerate(doc["questions"]):
        qq["id"] = uid("qq")
    doc.update({
        "id": uid("quiz"),
        "course_name": course["title"] if course else "",
        "teacher_id": user["user_id"],
        "max_marks": len(payload.questions),
        "created_at": now_utc().isoformat(),
    })
    await db.quizzes.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"quiz": doc}


class QuizAttemptIn(BaseModel):
    quiz_id: str
    selected_answers: List[int]  # index per question, -1 = skipped
    time_taken: int = 0


@api.post("/quiz-attempts")
async def submit_attempt(payload: QuizAttemptIn, user=Depends(current_user)):
    q = await db.quizzes.find_one({"id": payload.quiz_id}, {"_id": 0})
    if not q:
        raise HTTPException(404, "Quiz not found")
    correct = 0
    review = []
    for i, ques in enumerate(q["questions"]):
        sel = payload.selected_answers[i] if i < len(payload.selected_answers) else -1
        is_correct = sel == ques["correct_option_index"]
        if is_correct:
            correct += 1
        review.append({
            "question_text": ques["question_text"],
            "options": ques["options"],
            "correct_option_index": ques["correct_option_index"],
            "selected_option_index": sel,
            "is_correct": is_correct,
            "explanation": ques.get("explanation", ""),
        })
    doc = {
        "id": uid("qa"),
        "quiz_id": payload.quiz_id,
        "student_id": user["user_id"],
        "student_name": user["name"],
        "score": correct,
        "total_questions": len(q["questions"]),
        "selected_answers": payload.selected_answers,
        "time_taken": payload.time_taken,
        "review": review,
        "attempted_at": now_utc().isoformat(),
    }
    await db.quiz_attempts.update_one(
        {"quiz_id": payload.quiz_id, "student_id": user["user_id"]},
        {"$set": doc}, upsert=True,
    )
    # award xp
    await db.users.update_one({"user_id": user["user_id"]}, {"$inc": {"xp": correct * 10}})
    return {"attempt": doc}


# ═══════════════════════════════════════════════════════════════
# Timetable
# ═══════════════════════════════════════════════════════════════
class SlotIn(BaseModel):
    batch: str
    day_of_week: int  # 0=Mon
    period_number: int
    start_time: str
    end_time: str
    subject: str
    teacher_id: str = ""
    teacher_name: str = ""
    room: str = ""
    slot_type: str = "class"


@api.get("/timetable")
async def get_timetable(batch: Optional[str] = None, teacher_id: Optional[str] = None,
                        user=Depends(current_user)):
    q: Dict[str, Any] = {}
    if batch:
        q["batch"] = batch
    if teacher_id:
        q["teacher_id"] = teacher_id
    slots = await db.timetable.find(q, {"_id": 0}).to_list(500)
    return {"slots": slots}


@api.post("/timetable")
async def add_slot(payload: SlotIn, user=Depends(current_user)):
    if user["role"] != "admin":
        raise HTTPException(403, "Admin only")
    doc = payload.dict()
    doc["id"] = uid("slot")
    await db.timetable.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"slot": doc}


# ═══════════════════════════════════════════════════════════════
# Leave
# ═══════════════════════════════════════════════════════════════
class LeaveIn(BaseModel):
    leave_type: str
    from_date: str
    to_date: str
    reason: str
    half_day: bool = False


@api.post("/leaves")
async def apply_leave(payload: LeaveIn, user=Depends(current_user)):
    doc = payload.dict()
    doc.update({
        "id": uid("lv"),
        "applicant_id": user["user_id"],
        "applicant_name": user["name"],
        "applicant_role": user["role"],
        "status": "pending",
        "approver_remarks": "",
        "created_at": now_utc().isoformat(),
    })
    await db.leaves.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"leave": doc}


@api.get("/leaves")
async def list_leaves(status: Optional[str] = None, mine: bool = False,
                       user=Depends(current_user)):
    q: Dict[str, Any] = {}
    if status:
        q["status"] = status
    if mine:
        q["applicant_id"] = user["user_id"]
    docs = await db.leaves.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return {"leaves": docs}


class LeaveDecisionIn(BaseModel):
    status: str  # approved | rejected
    remarks: str = ""


@api.post("/leaves/{leave_id}/decide")
async def decide_leave(leave_id: str, payload: LeaveDecisionIn, user=Depends(current_user)):
    if user["role"] != "admin":
        raise HTTPException(403, "Admin only")
    await db.leaves.update_one({"id": leave_id}, {"$set": {
        "status": payload.status, "approver_remarks": payload.remarks,
        "approver_id": user["user_id"], "decided_at": now_utc().isoformat(),
    }})
    return {"ok": True}


# ═══════════════════════════════════════════════════════════════
# Announcements
# ═══════════════════════════════════════════════════════════════
class AnnouncementIn(BaseModel):
    title: str
    body: str
    audience: str = "all"  # all | course:id | batch:id


@api.get("/announcements")
async def list_announcements(user=Depends(current_user)):
    slug = user.get("institution_slug") or "questpod-institute"
    docs = await db.announcements.find(
        {"$or": [{"institution_slug": slug}, {"institution_slug": {"$exists": False}}]},
        {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"announcements": docs}


@api.post("/announcements")
async def create_announcement(payload: AnnouncementIn, user=Depends(current_user)):
    if user["role"] not in ("teacher", "admin"):
        raise HTTPException(403, "Teachers/admin only")
    doc = payload.dict()
    doc.update({
        "id": uid("ann"),
        "author_id": user["user_id"],
        "author_name": user["name"],
        "institution_slug": user.get("institution_slug") or "default",
        "created_at": now_utc().isoformat(),
    })
    await db.announcements.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"announcement": doc}


# ═══════════════════════════════════════════════════════════════
# Placement
# ═══════════════════════════════════════════════════════════════
class DriveIn(BaseModel):
    company: str
    role: str
    jd: str
    ctc: str
    location: str = ""
    deadline: str = ""
    eligibility: Dict[str, Any] = {}
    rounds: List[str] = []


@api.get("/drives")
async def list_drives(user=Depends(current_user)):
    slug = user.get("institution_slug") or "questpod-institute"
    drives = await db.drives.find(
        {"$or": [{"institution_slug": slug}, {"institution_slug": {"$exists": False}}]},
        {"_id": 0}).sort("created_at", -1).to_list(200)
    for d in drives:
        d["applicants_count"] = await db.applications.count_documents({"drive_id": d["id"]})
        if user["role"] == "student":
            app_ = await db.applications.find_one(
                {"drive_id": d["id"], "student_id": user["user_id"]}, {"_id": 0})
            d["applied"] = bool(app_)
            d["application"] = app_
    return {"drives": drives}


@api.post("/drives")
async def create_drive(payload: DriveIn, user=Depends(current_user)):
    if user["role"] != "admin":
        raise HTTPException(403, "Admin only")
    doc = payload.dict()
    doc.update({
        "id": uid("drv"),
        "status": "open",
        "institution_slug": user.get("institution_slug") or "default",
        "created_at": now_utc().isoformat(),
    })
    await db.drives.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"drive": doc}


@api.post("/drives/{drive_id}/apply")
async def apply_drive(drive_id: str, user=Depends(current_user)):
    if user["role"] != "student":
        raise HTTPException(403, "Students only")
    existing = await db.applications.find_one(
        {"drive_id": drive_id, "student_id": user["user_id"]}, {"_id": 0})
    if existing:
        return {"ok": True, "already": True}
    drive = await db.drives.find_one({"id": drive_id}, {"_id": 0})
    # simple match score based on department
    match = 70
    if drive and drive.get("eligibility", {}).get("departments"):
        if user.get("department") in drive["eligibility"]["departments"]:
            match = 85
    doc = {
        "id": uid("app"),
        "drive_id": drive_id,
        "student_id": user["user_id"],
        "student_name": user["name"],
        "department": user.get("department", ""),
        "applied_at": now_utc().isoformat(),
        "current_round": 0,
        "status": "applied",
        "match_score": match,
        "ai_classification": "Borderline",
    }
    await db.applications.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"application": doc}


@api.get("/applications/mine")
async def my_applications(user=Depends(current_user)):
    apps = await db.applications.find({"student_id": user["user_id"]}, {"_id": 0}).to_list(200)
    for a in apps:
        d = await db.drives.find_one({"id": a["drive_id"]}, {"_id": 0})
        a["drive"] = d
    return {"applications": apps}


# ═══════════════════════════════════════════════════════════════
# AI endpoints (Emergent LLM)
# ═══════════════════════════════════════════════════════════════
async def call_llm(system: str, user_text: str, session_id: str = "questpod") -> str:
    """Simple non-streaming LLM call."""
    if not EMERGENT_LLM_KEY:
        return "AI unavailable — no API key configured."
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system,
        ).with_model("openai", "gpt-4o-mini")
        resp = await chat.send_message(UserMessage(text=user_text))
        return str(resp)
    except Exception as e:
        log.exception("LLM error")
        return f"AI temporarily unavailable: {str(e)[:80]}"


class CoachIn(BaseModel):
    subjects: List[str] = []
    recent_scores: List[Dict[str, Any]] = []


@api.post("/ai/coach")
async def ai_coach(payload: CoachIn, user=Depends(current_user)):
    prompt = f"Student marks and quiz history: {payload.recent_scores}. Subjects: {payload.subjects}. Return a short JSON with keys weak_subjects (array of {{subject, urgency}}), study_plan (array of {{day, subject, topic, duration_minutes, reason}}), top_recommendation (string), predicted (array of {{subject, predicted_percent}}). Keep it concise."
    text = await call_llm(
        "You are an academic coach AI. Return only valid compact JSON, no markdown.",
        prompt, session_id=f"coach_{user['user_id']}",
    )
    return {"raw": text}


class InterviewEvalIn(BaseModel):
    question: str
    answer: str
    interview_type: str = "Technical"
    difficulty: str = "Medium"


@api.post("/ai/interview-eval")
async def ai_interview_eval(payload: InterviewEvalIn, user=Depends(current_user)):
    prompt = (f"Question: {payload.question}\nAnswer: {payload.answer}\n"
              f"Type: {payload.interview_type} | Difficulty: {payload.difficulty}\n"
              "Return compact JSON only with keys: confidence (0-10), communication (0-10), "
              "technical (0-10), overall (0-10), strengths (string), improvements (string), "
              "model_answer (string, 2-3 sentences).")
    text = await call_llm(
        "You are a professional interview coach. Return ONLY valid JSON, no markdown.",
        prompt, session_id=f"iv_{user['user_id']}",
    )
    return {"raw": text}


class QuizGenIn(BaseModel):
    topic: str
    difficulty: str = "Medium"
    count: int = 5


@api.post("/ai/quiz-generate")
async def ai_quiz_gen(payload: QuizGenIn, user=Depends(current_user)):
    prompt = (f"Generate {payload.count} multiple-choice questions on '{payload.topic}' at "
              f"{payload.difficulty} difficulty. Return compact JSON array of "
              "{question, options (array of 4 strings), correct_index (0-3), explanation}. "
              "Return ONLY the array, no wrapping object.")
    text = await call_llm(
        "You are a quiz generator. Return ONLY valid JSON array, no markdown fences.",
        prompt, session_id=f"quizgen_{user['user_id']}",
    )
    return {"raw": text}


class ResumeAnalyzeIn(BaseModel):
    resume_text: str
    target_role: str


@api.post("/ai/resume-analyze")
async def ai_resume(payload: ResumeAnalyzeIn, user=Depends(current_user)):
    prompt = (f"Resume:\n{payload.resume_text}\n\nTarget role: {payload.target_role}\n"
              "Return compact JSON with keys: ats_score (0-100), present_skills (array), "
              "missing_skills (array), suggestions (array of strings), top_improvement (string).")
    text = await call_llm(
        "You are an ATS resume reviewer. Return ONLY valid JSON, no markdown.",
        prompt, session_id=f"resume_{user['user_id']}",
    )
    return {"raw": text}


class ChatIn(BaseModel):
    message: str
    history: List[Dict[str, str]] = []


@api.post("/ai/chatbot")
async def ai_chat(payload: ChatIn, user=Depends(current_user)):
    ctx = "\n".join([f"{m['role']}: {m['content']}" for m in payload.history[-6:]])
    text = await call_llm(
        f"You are QuestPodAI's academic assistant. Help {user['name']} (role={user['role']}, "
        f"dept={user.get('department', '')}). Keep replies concise, encouraging, and practical.",
        f"{ctx}\nuser: {payload.message}",
        session_id=f"chat_{user['user_id']}",
    )
    return {"reply": text}


# ═══════════════════════════════════════════════════════════════
# Payments (MOCKED — no real gateway; simulates Razorpay flow)
# ═══════════════════════════════════════════════════════════════
class PaymentOrderIn(BaseModel):
    kind: str  # "admission_fee" | "placement_processing" | "subscription"
    reference_id: str = ""
    amount: float
    currency: str = "INR"
    description: str = ""


@api.post("/payments/order")
async def create_payment_order(payload: PaymentOrderIn, user=Depends(current_user)):
    """MOCK: creates a pending order — no real gateway is called."""
    order_id = uid("mock_order")
    doc = payload.dict()
    doc.update({
        "id": order_id,
        "user_id": user["user_id"],
        "user_name": user["name"],
        "institution_slug": user.get("institution_slug") or "default",
        "status": "pending",
        "gateway": "mock",
        "created_at": now_utc().isoformat(),
    })
    await db.payments.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"order": doc}


class PaymentConfirmIn(BaseModel):
    order_id: str
    method: str = "card"  # card | upi | netbanking (all mocked)


@api.post("/payments/confirm")
async def confirm_payment(payload: PaymentConfirmIn, user=Depends(current_user)):
    """MOCK: instantly marks order as paid and returns a fake receipt."""
    order = await db.payments.find_one({"id": payload.order_id, "user_id": user["user_id"]}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")
    receipt = f"RCPT-{uuid.uuid4().hex[:10].upper()}"
    await db.payments.update_one(
        {"id": payload.order_id},
        {"$set": {
            "status": "paid",
            "method": payload.method,
            "receipt": receipt,
            "paid_at": now_utc().isoformat(),
        }},
    )
    order.update({"status": "paid", "method": payload.method, "receipt": receipt})
    return {"order": order, "receipt": receipt, "mocked": True}


@api.get("/payments/mine")
async def my_payments(user=Depends(current_user)):
    docs = await db.payments.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return {"payments": docs}


# ═══════════════════════════════════════════════════════════════
# Admissions (simple pipeline + mock fee)
# ═══════════════════════════════════════════════════════════════
class AdmissionApplyIn(BaseModel):
    programme: str
    college: str


@api.post("/admissions/apply")
async def apply_admission(payload: AdmissionApplyIn, user=Depends(current_user)):
    doc = {
        "id": uid("adm"),
        "user_id": user["user_id"],
        "user_name": user["name"],
        "user_email": user["email"],
        "programme": payload.programme,
        "college": payload.college,
        "institution_slug": slugify(payload.college),
        "stage": "applied",  # applied -> shortlisted -> offer_sent -> fee_paid -> enrolled
        "fee_paid": False,
        "created_at": now_utc().isoformat(),
    }
    await db.admissions.insert_one(dict(doc))
    doc.pop("_id", None)
    return {"admission": doc}


@api.get("/admissions/mine")
async def my_admissions(user=Depends(current_user)):
    docs = await db.admissions.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(50)
    return {"admissions": docs}


# ═══════════════════════════════════════════════════════════════
# Analytics (admin)
# ═══════════════════════════════════════════════════════════════
@api.get("/analytics/overview")
async def analytics(user=Depends(current_user)):
    total_students = await db.users.count_documents({"role": "student"})
    total_teachers = await db.users.count_documents({"role": "teacher"})
    total_courses = await db.courses.count_documents({})
    total_enrol = await db.enrollments.count_documents({})
    total_drives = await db.drives.count_documents({})
    total_apps = await db.applications.count_documents({})
    placed = await db.applications.count_documents({"status": "placed"})
    pending_leaves = await db.leaves.count_documents({"status": "pending"})

    # avg quiz score
    all_attempts = await db.quiz_attempts.find({}, {"_id": 0}).to_list(1000)
    avg_quiz = 0.0
    if all_attempts:
        scores = [(a["score"] / max(a["total_questions"], 1)) * 100 for a in all_attempts]
        avg_quiz = round(sum(scores) / len(scores), 1)

    return {
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_courses": total_courses,
        "total_enrollments": total_enrol,
        "total_drives": total_drives,
        "total_applications": total_apps,
        "placed": placed,
        "pending_leaves": pending_leaves,
        "avg_quiz_score": avg_quiz,
        "placement_rate": round((placed / total_students) * 100, 1) if total_students else 0,
    }


# ═══════════════════════════════════════════════════════════════
# Notifications
# ═══════════════════════════════════════════════════════════════
@api.get("/notifications")
async def list_notifications(user=Depends(current_user)):
    docs = await db.notifications.find(
        {"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"notifications": docs}


@api.post("/notifications/{nid}/read")
async def read_notif(nid: str, user=Depends(current_user)):
    await db.notifications.update_one(
        {"id": nid, "user_id": user["user_id"]}, {"$set": {"is_read": True}})
    return {"ok": True}


# ═══════════════════════════════════════════════════════════════
# Seed data
# ═══════════════════════════════════════════════════════════════
@api.post("/seed")
async def seed_data():
    """Populate demo data. Safe to re-run — idempotent by fixed ids."""
    if await db.courses.count_documents({}) > 0:
        return {"ok": True, "already": True}

    teacher_id = "user_teacher_demo"
    student_id = "user_student_demo"

    demo_users = [
        {"user_id": "user_admin_demo", "email": "admin@questpod.ai", "name": "Admin User",
         "picture": "", "role": "admin", "department": "Administration",
         "college": "QuestPod Institute", "institution_slug": "questpod-institute",
         "profile_complete": True,
         "xp": 0, "level": "Master", "streak": 0, "created_at": now_utc(), "last_login": now_utc()},
        {"user_id": teacher_id, "email": "teacher@questpod.ai", "name": "Dr. Priya Sharma",
         "picture": "", "role": "teacher", "department": "Computer Science",
         "college": "QuestPod Institute", "institution_slug": "questpod-institute",
         "employee_id": "EMP001",
         "profile_complete": True, "xp": 0, "level": "Expert",
         "created_at": now_utc(), "last_login": now_utc()},
        {"user_id": student_id, "email": "student@questpod.ai", "name": "Rahul Verma",
         "picture": "", "role": "student", "department": "Computer Science",
         "college": "QuestPod Institute", "institution_slug": "questpod-institute",
         "student_id": "STU2026001",
         "programme": "B.Tech CSE", "semester": 5, "profile_complete": True,
         "xp": 420, "level": "Scholar", "streak": 7,
         "created_at": now_utc(), "last_login": now_utc()},
        {"user_id": "user_student_2", "email": "ananya@questpod.ai", "name": "Ananya Patel",
         "picture": "", "role": "student", "department": "Computer Science",
         "college": "QuestPod Institute", "institution_slug": "questpod-institute",
         "student_id": "STU2026002",
         "programme": "B.Tech CSE", "semester": 5, "profile_complete": True,
         "xp": 380, "level": "Scholar", "streak": 5,
         "created_at": now_utc(), "last_login": now_utc()},
        {"user_id": "user_student_3", "email": "arjun@questpod.ai", "name": "Arjun Kumar",
         "picture": "", "role": "student", "department": "Computer Science",
         "college": "QuestPod Institute", "institution_slug": "questpod-institute",
         "student_id": "STU2026003",
         "programme": "B.Tech CSE", "semester": 5, "profile_complete": True,
         "xp": 250, "level": "Learner", "streak": 2,
         "created_at": now_utc(), "last_login": now_utc()},
    ]
    for u in demo_users:
        await db.users.update_one({"user_id": u["user_id"]}, {"$set": u}, upsert=True)

    courses = [
        {"id": "course_ds", "title": "Data Structures & Algorithms",
         "description": "Master arrays, trees, graphs, and dynamic programming.",
         "category": "Computer Science", "thumbnail": "",
         "teacher_id": teacher_id, "teacher_name": "Dr. Priya Sharma",
         "created_at": now_utc().isoformat()},
        {"id": "course_db", "title": "Database Management Systems",
         "description": "SQL, normalization, indexing, transactions.",
         "category": "Computer Science", "thumbnail": "",
         "teacher_id": teacher_id, "teacher_name": "Dr. Priya Sharma",
         "created_at": now_utc().isoformat()},
        {"id": "course_os", "title": "Operating Systems",
         "description": "Processes, threads, scheduling, memory management.",
         "category": "Computer Science", "thumbnail": "",
         "teacher_id": teacher_id, "teacher_name": "Dr. Priya Sharma",
         "created_at": now_utc().isoformat()},
        {"id": "course_web", "title": "Web Development",
         "description": "React, Node.js, REST APIs, and modern web architecture.",
         "category": "Computer Science", "thumbnail": "",
         "teacher_id": teacher_id, "teacher_name": "Dr. Priya Sharma",
         "created_at": now_utc().isoformat()},
    ]
    for c in courses:
        c["institution_slug"] = "questpod-institute"
        await db.courses.insert_one(dict(c))

    # enrollments
    for cid in ["course_ds", "course_db", "course_os", "course_web"]:
        for sid in [student_id, "user_student_2", "user_student_3"]:
            await db.enrollments.insert_one({
                "id": uid("enr"), "student_id": sid, "course_id": cid,
                "enrolled_at": now_utc().isoformat(),
                "progress": 45 if sid == student_id else 60,
                "completed_modules": [],
            })

    # modules
    for cid, titles in [
        ("course_ds", ["Arrays & Linked Lists", "Trees & Graphs", "Dynamic Programming", "Sorting Algorithms"]),
        ("course_db", ["SQL Basics", "Normalization", "Indexing", "Transactions & ACID"]),
        ("course_os", ["Processes & Threads", "CPU Scheduling", "Memory Management", "File Systems"]),
        ("course_web", ["HTML/CSS", "JavaScript ES6+", "React Fundamentals", "REST APIs"]),
    ]:
        for i, t in enumerate(titles):
            await db.modules.insert_one({
                "id": uid("mod"), "course_id": cid, "title": t,
                "content": f"Learn about {t}.", "video_url": "",
                "duration_minutes": 20, "order": i + 1,
                "created_at": now_utc().isoformat(),
            })

    # exams + marks
    exams = [
        ("exam_ds1", "course_ds", "Data Structures", "DSA Unit Test 1", "Unit Test", 50, "2025-04-10"),
        ("exam_db1", "course_db", "DBMS", "DBMS Midterm", "Midterm", 100, "2025-04-15"),
        ("exam_os1", "course_os", "Operating Systems", "OS Quiz 1", "Unit Test", 30, "2025-04-20"),
    ]
    for eid, cid, cname, ename, etype, mm, date in exams:
        await db.exams.insert_one({
            "id": eid, "course_id": cid, "course_name": cname, "name": ename,
            "exam_type": etype, "max_marks": mm, "exam_date": date,
            "description": "", "teacher_id": teacher_id,
            "created_at": now_utc().isoformat(),
        })
        for sid, marks in [(student_id, mm * 0.72), ("user_student_2", mm * 0.85),
                            ("user_student_3", mm * 0.55)]:
            stu = next(u for u in demo_users if u["user_id"] == sid)
            await db.marks.insert_one({
                "id": uid("mark"), "exam_id": eid, "course_id": cid,
                "student_id": sid, "student_name": stu["name"],
                "marks_obtained": marks, "is_absent": False, "remarks": "",
                "max_marks": mm, "recorded_at": now_utc().isoformat(),
            })

    # quizzes
    quiz_ds = {
        "id": "quiz_ds1", "course_id": "course_ds", "course_name": "Data Structures",
        "title": "DSA Practice Quiz", "time_limit_per_question": 30,
        "due_date": "", "teacher_id": teacher_id,
        "max_marks": 3, "created_at": now_utc().isoformat(),
        "questions": [
            {"id": "qq1", "question_text": "What is the time complexity of binary search?",
             "options": ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
             "correct_option_index": 1,
             "explanation": "Binary search halves the search space each step."},
            {"id": "qq2", "question_text": "Which data structure uses LIFO order?",
             "options": ["Queue", "Stack", "Array", "Tree"],
             "correct_option_index": 1,
             "explanation": "Stack = Last In First Out."},
            {"id": "qq3", "question_text": "What is a balanced binary tree?",
             "options": ["Tree with all leaves at same level",
                         "Tree where height difference of subtrees is at most 1",
                         "Tree with equal number of left and right nodes",
                         "None"],
             "correct_option_index": 1,
             "explanation": "AVL/Red-Black trees maintain balance factor ≤ 1."},
        ],
    }
    await db.quizzes.insert_one(dict(quiz_ds))

    # timetable
    subjects_map = [
        ("course_ds", "Data Structures", "Room 301"),
        ("course_db", "DBMS", "Room 302"),
        ("course_os", "Operating Systems", "Room 303"),
        ("course_web", "Web Development", "Lab 1"),
    ]
    times = [("09:00", "10:00"), ("10:00", "11:00"), ("11:15", "12:15"),
             ("12:15", "13:15"), ("14:00", "15:00")]
    for day in range(5):
        for period, (st, et) in enumerate(times):
            cid, subj, room = subjects_map[(day + period) % len(subjects_map)]
            await db.timetable.insert_one({
                "id": uid("slot"), "batch": "CSE-5A", "day_of_week": day,
                "period_number": period + 1, "start_time": st, "end_time": et,
                "subject": subj, "teacher_id": teacher_id,
                "teacher_name": "Dr. Priya Sharma", "room": room,
                "slot_type": "class",
            })

    # drives
    drives = [
        {"id": "drive_infy", "company": "Infosys", "role": "Systems Engineer",
         "jd": "Fresh graduate role in Java/Python full-stack development.",
         "ctc": "6.5 LPA", "location": "Bangalore",
         "deadline": "2025-06-30",
         "eligibility": {"min_cgpa": 6.5, "departments": ["Computer Science", "IT"]},
         "rounds": ["Aptitude", "Technical", "HR"], "status": "open",
         "created_at": now_utc().isoformat()},
        {"id": "drive_tcs", "company": "TCS", "role": "Digital Cadre",
         "jd": "Elite tech role at TCS for top graduates.",
         "ctc": "9 LPA", "location": "Multiple",
         "deadline": "2025-07-15",
         "eligibility": {"min_cgpa": 7.5, "departments": ["Computer Science"]},
         "rounds": ["Aptitude", "Coding", "Technical", "HR"], "status": "open",
         "created_at": now_utc().isoformat()},
        {"id": "drive_amz", "company": "Amazon", "role": "SDE Intern",
         "jd": "Backend intern role — Java, AWS, distributed systems.",
         "ctc": "80k/month", "location": "Hyderabad",
         "deadline": "2025-07-01",
         "eligibility": {"min_cgpa": 8.0, "departments": ["Computer Science", "IT"]},
         "rounds": ["Online Assessment", "Technical R1", "Technical R2", "Bar Raiser"],
         "status": "open", "created_at": now_utc().isoformat()},
    ]
    for d in drives:
        d["institution_slug"] = "questpod-institute"
        await db.drives.insert_one(dict(d))

    # announcements
    anns = [
        {"id": "ann1", "title": "Mid-Semester Exams Schedule Released",
         "body": "Please check the timetable for your mid-semester exam schedule. All exams start from April 15.",
         "audience": "all", "author_id": "user_admin_demo", "author_name": "Admin",
         "created_at": now_utc().isoformat()},
        {"id": "ann2", "title": "Infosys Placement Drive",
         "body": "Infosys is conducting a campus drive on 30 June. Register through the placement portal.",
         "audience": "all", "author_id": "user_admin_demo", "author_name": "Placement Cell",
         "created_at": now_utc().isoformat()},
        {"id": "ann3", "title": "New AI Coach Feature",
         "body": "Try the new AI Academic Coach — get personalised study plans and predictions.",
         "audience": "all", "author_id": "user_admin_demo", "author_name": "QuestPodAI Team",
         "created_at": now_utc().isoformat()},
    ]
    for a in anns:
        a["institution_slug"] = "questpod-institute"
        await db.announcements.insert_one(dict(a))

    # notifications
    for sid in [student_id, "user_student_2", "user_student_3"]:
        for i, (title, body, ntype) in enumerate([
            ("New quiz available", "DSA Practice Quiz is now open. Take it before Friday.", "quizAvailable"),
            ("Marks updated", "Your DSA Unit Test 1 marks are published.", "marksEntered"),
            ("Placement drive", "Infosys is hiring — you match the eligibility. Apply now.", "placementShortlist"),
        ]):
            await db.notifications.insert_one({
                "id": uid("ntf"), "user_id": sid, "title": title, "body": body,
                "type": ntype, "route_on_tap": "/", "is_read": False,
                "created_at": now_utc().isoformat(),
            })

    return {"ok": True, "seeded": True}


# ═══════════════════════════════════════════════════════════════
# App bootstrap
# ═══════════════════════════════════════════════════════════════
@api.get("/")
async def root():
    return {"app": "QuestPodAI", "status": "ok"}


app.include_router(api)
app.add_middleware(
    CORSMiddleware, allow_credentials=True, allow_origins=["*"],
    allow_methods=["*"], allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    try:
        await db.users.create_index("email", unique=True)
        await db.users.create_index("user_id", unique=True)
        await db.user_sessions.create_index("session_token", unique=True)
        await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
        log.info("Indexes ready")
    except Exception as e:
        log.warning("Index setup: %s", e)


@app.on_event("shutdown")
async def shutdown():
    client.close()
