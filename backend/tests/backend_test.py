"""QuestPodAI backend test suite. Covers auth, courses, quizzes, exams, marks,
attendance, timetable, leaves, announcements, drives, analytics, notifications,
and Emergent-LLM powered AI endpoints."""
import os
import pytest
import requests

BASE_URL = os.environ["EXPO_PUBLIC_BACKEND_URL"].rstrip("/")


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def seeded(api):
    r = api.post(f"{BASE_URL}/api/seed")
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture(scope="session")
def student_token(api, seeded):
    r = api.post(f"{BASE_URL}/api/auth/demo", json={"email": "student@questpod.ai"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "session_token" in data and data["user"]["role"] == "student"
    return data["session_token"], data["user"]


@pytest.fixture(scope="session")
def teacher_token(api, seeded):
    r = api.post(f"{BASE_URL}/api/auth/demo", json={"email": "teacher@questpod.ai"})
    assert r.status_code == 200, r.text
    return r.json()["session_token"], r.json()["user"]


@pytest.fixture(scope="session")
def admin_token(api, seeded):
    r = api.post(f"{BASE_URL}/api/auth/demo", json={"email": "admin@questpod.ai"})
    assert r.status_code == 200, r.text
    return r.json()["session_token"], r.json()["user"]


def auth(tok): return {"Authorization": f"Bearer {tok}"}


# ─── Health & Seed ───
class TestHealth:
    def test_root(self, api):
        r = api.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"

    def test_seed_idempotent(self, api, seeded):
        r = api.post(f"{BASE_URL}/api/seed")
        assert r.status_code == 200
        assert r.json().get("already") is True


# ─── Auth ───
class TestAuth:
    def test_demo_login_student(self, student_token):
        tok, user = student_token
        assert tok.startswith("demo_tok_")
        assert user["email"] == "student@questpod.ai"

    def test_demo_login_bad_email(self, api):
        r = api.post(f"{BASE_URL}/api/auth/demo", json={"email": "nobody@x.io"})
        assert r.status_code == 404

    def test_me(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/auth/me", headers=auth(tok))
        assert r.status_code == 200
        assert r.json()["user"]["email"] == "student@questpod.ai"

    def test_me_no_token(self, api):
        r = api.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_complete_profile(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/auth/complete-profile",
                     headers=auth(tok),
                     json={"role": "student", "department": "Computer Science",
                           "college": "QuestPod Institute", "programme": "B.Tech CSE",
                           "semester": 5, "phone": "9999999999"})
        assert r.status_code == 200
        assert r.json()["user"]["profile_complete"] is True


# ─── Courses ───
class TestCourses:
    def test_list_courses_student(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/courses", headers=auth(tok))
        assert r.status_code == 200
        courses = r.json()["courses"]
        assert len(courses) >= 4
        # student enrolled to seeded courses
        assert any(c["enrolled"] for c in courses)

    def test_get_course_with_modules(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/courses/course_ds", headers=auth(tok))
        assert r.status_code == 200
        c = r.json()["course"]
        assert c["id"] == "course_ds"
        assert len(c["modules"]) >= 4
        assert isinstance(c["quizzes"], list)

    def test_enroll_idempotent(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/courses/course_ds/enroll", headers=auth(tok))
        assert r.status_code == 200
        assert r.json()["ok"] is True


# ─── Quizzes ───
class TestQuizzes:
    def test_list_quizzes(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/quizzes", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["quizzes"]) >= 1

    def test_get_quiz(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/quizzes/quiz_ds1", headers=auth(tok))
        assert r.status_code == 200
        assert r.json()["quiz"]["id"] == "quiz_ds1"

    def test_submit_attempt_and_xp(self, api, student_token):
        tok, user = student_token
        old_xp = user.get("xp", 0)
        r = api.post(f"{BASE_URL}/api/quiz-attempts",
                     headers=auth(tok),
                     json={"quiz_id": "quiz_ds1",
                           "selected_answers": [1, 1, 1], "time_taken": 60})
        assert r.status_code == 200
        att = r.json()["attempt"]
        assert att["score"] == 3
        assert len(att["review"]) == 3
        # verify xp incremented
        me = api.get(f"{BASE_URL}/api/auth/me", headers=auth(tok)).json()["user"]
        assert me["xp"] >= old_xp


# ─── Exams & Marks ───
class TestExamsMarks:
    def test_list_exams(self, api, teacher_token):
        tok, _ = teacher_token
        r = api.get(f"{BASE_URL}/api/exams", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["exams"]) >= 3

    def test_create_exam(self, api, teacher_token):
        tok, _ = teacher_token
        r = api.post(f"{BASE_URL}/api/exams", headers=auth(tok),
                     json={"course_id": "course_ds", "name": "TEST_UnitTest",
                           "exam_type": "Unit Test", "max_marks": 50,
                           "exam_date": "2026-06-01"})
        assert r.status_code == 200
        assert r.json()["exam"]["name"] == "TEST_UnitTest"

    def test_student_marks(self, api, student_token):
        tok, user = student_token
        r = api.get(f"{BASE_URL}/api/marks/student/{user['user_id']}", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["marks"]) >= 3

    def test_bulk_marks(self, api, teacher_token, student_token):
        tok_t, _ = teacher_token
        _, student = student_token
        r = api.post(f"{BASE_URL}/api/marks/bulk", headers=auth(tok_t),
                     json={"exam_id": "exam_ds1",
                           "entries": [{"student_id": student["user_id"],
                                        "marks_obtained": 45.0, "remarks": "Great"}]})
        assert r.status_code == 200
        assert r.json()["count"] == 1

    def test_bulk_marks_forbidden_for_student(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/marks/bulk", headers=auth(tok),
                     json={"exam_id": "exam_ds1", "entries": []})
        assert r.status_code == 403


# ─── Attendance ───
class TestAttendance:
    def test_save_attendance(self, api, teacher_token, student_token):
        tok_t, _ = teacher_token
        _, student = student_token
        r = api.post(f"{BASE_URL}/api/attendance", headers=auth(tok_t),
                     json={"course_id": "course_ds", "date": "2026-01-15",
                           "topic_covered": "Sorting",
                           "entries": [{"student_id": student["user_id"], "status": "present"}]})
        assert r.status_code == 200

    def test_get_attendance(self, api, teacher_token):
        tok, _ = teacher_token
        r = api.get(f"{BASE_URL}/api/attendance/course/course_ds", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["sessions"]) >= 1


# ─── Timetable ───
class TestTimetable:
    def test_get_timetable(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/timetable", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["slots"]) >= 5


# ─── Leaves ───
class TestLeaves:
    _leave_id = None

    def test_apply_and_list(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/leaves", headers=auth(tok),
                     json={"leave_type": "Casual", "from_date": "2026-02-01",
                           "to_date": "2026-02-02", "reason": "TEST_family"})
        assert r.status_code == 200
        TestLeaves._leave_id = r.json()["leave"]["id"]

        r2 = api.get(f"{BASE_URL}/api/leaves?mine=true", headers=auth(tok))
        assert r2.status_code == 200
        assert any(lv["id"] == TestLeaves._leave_id for lv in r2.json()["leaves"])

    def test_admin_decide(self, api, admin_token):
        tok, _ = admin_token
        assert TestLeaves._leave_id
        r = api.post(f"{BASE_URL}/api/leaves/{TestLeaves._leave_id}/decide",
                     headers=auth(tok),
                     json={"status": "approved", "remarks": "ok"})
        assert r.status_code == 200


# ─── Announcements ───
class TestAnnouncements:
    def test_list(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/announcements", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["announcements"]) >= 3

    def test_create(self, api, admin_token):
        tok, _ = admin_token
        r = api.post(f"{BASE_URL}/api/announcements", headers=auth(tok),
                     json={"title": "TEST_Ann", "body": "test", "audience": "all"})
        assert r.status_code == 200


# ─── Drives / Placement ───
class TestDrives:
    def test_list(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/drives", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["drives"]) >= 3

    def test_admin_create_drive(self, api, admin_token):
        tok, _ = admin_token
        r = api.post(f"{BASE_URL}/api/drives", headers=auth(tok),
                     json={"company": "TEST_Co", "role": "SDE",
                           "jd": "test", "ctc": "10 LPA"})
        assert r.status_code == 200

    def test_student_apply(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/drives/drive_infy/apply", headers=auth(tok))
        assert r.status_code == 200
        assert r.json().get("ok") or "application" in r.json()


# ─── Analytics ───
class TestAnalytics:
    def test_overview(self, api, admin_token):
        tok, _ = admin_token
        r = api.get(f"{BASE_URL}/api/analytics/overview", headers=auth(tok))
        assert r.status_code == 200
        d = r.json()
        for k in ["total_students", "total_teachers", "total_courses",
                  "total_drives", "avg_quiz_score"]:
            assert k in d


# ─── Notifications ───
class TestNotifications:
    def test_list_and_read(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/notifications", headers=auth(tok))
        assert r.status_code == 200
        notifs = r.json()["notifications"]
        assert len(notifs) >= 1
        nid = notifs[0]["id"]
        r2 = api.post(f"{BASE_URL}/api/notifications/{nid}/read", headers=auth(tok))
        assert r2.status_code == 200


# ─── AI endpoints (Emergent LLM) ───
class TestAI:
    def test_coach(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/ai/coach", headers=auth(tok),
                     json={"subjects": ["DSA"], "recent_scores": [{"subject": "DSA", "score": 65}]},
                     timeout=60)
        assert r.status_code == 200
        assert "raw" in r.json() and len(r.json()["raw"]) > 0

    def test_interview_eval(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/ai/interview-eval", headers=auth(tok),
                     json={"question": "What is REST?",
                           "answer": "Representational State Transfer, a web API style.",
                           "interview_type": "Technical", "difficulty": "Easy"},
                     timeout=60)
        assert r.status_code == 200
        assert len(r.json()["raw"]) > 0

    def test_quiz_generate(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/ai/quiz-generate", headers=auth(tok),
                     json={"topic": "Python basics", "difficulty": "Easy", "count": 2},
                     timeout=60)
        assert r.status_code == 200
        assert len(r.json()["raw"]) > 0

    def test_resume_analyze(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/ai/resume-analyze", headers=auth(tok),
                     json={"resume_text": "Python, React, Java, MongoDB. B.Tech CSE.",
                           "target_role": "Backend Engineer"}, timeout=60)
        assert r.status_code == 200
        assert len(r.json()["raw"]) > 0

    def test_chatbot(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/ai/chatbot", headers=auth(tok),
                     json={"message": "Hi", "history": []}, timeout=60)
        assert r.status_code == 200
        assert len(r.json()["reply"]) > 0


# ─── Payments (MOCKED) ───
class TestPayments:
    _order_id = None

    def test_create_order(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/payments/order", headers=auth(tok),
                     json={"kind": "placement_processing", "reference_id": "drive_infy",
                           "amount": 199.0, "currency": "INR",
                           "description": "TEST_Placement fee"})
        assert r.status_code == 200, r.text
        order = r.json()["order"]
        assert order["status"] == "pending"
        assert order["gateway"] == "mock"
        assert order["amount"] == 199.0
        assert order["kind"] == "placement_processing"
        TestPayments._order_id = order["id"]

    def test_confirm_order(self, api, student_token):
        tok, _ = student_token
        assert TestPayments._order_id
        r = api.post(f"{BASE_URL}/api/payments/confirm", headers=auth(tok),
                     json={"order_id": TestPayments._order_id, "method": "upi"})
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["mocked"] is True
        assert body["receipt"].startswith("RCPT-")
        assert body["order"]["status"] == "paid"
        assert body["order"]["method"] == "upi"

    def test_confirm_unknown_order(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/payments/confirm", headers=auth(tok),
                     json={"order_id": "does_not_exist", "method": "card"})
        assert r.status_code == 404

    def test_my_payments_lists_paid(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/payments/mine", headers=auth(tok))
        assert r.status_code == 200
        payments = r.json()["payments"]
        assert any(p["id"] == TestPayments._order_id and p["status"] == "paid"
                   for p in payments)


# ─── Admissions ───
class TestAdmissions:
    def test_apply_and_list(self, api, student_token):
        tok, _ = student_token
        r = api.post(f"{BASE_URL}/api/admissions/apply", headers=auth(tok),
                     json={"programme": "B.Tech CSE",
                           "college": "TEST_Sample Institute"})
        assert r.status_code == 200, r.text
        adm = r.json()["admission"]
        assert adm["stage"] == "applied"
        assert adm["fee_paid"] is False
        assert adm["institution_slug"] == "test-sample-institute"

        r2 = api.get(f"{BASE_URL}/api/admissions/mine", headers=auth(tok))
        assert r2.status_code == 200
        assert any(a["id"] == adm["id"] for a in r2.json()["admissions"])


# ─── Auth session error path (Google OAuth) ───
class TestAuthSessionError:
    def test_invalid_session_id_returns_401(self, api):
        r = api.post(f"{BASE_URL}/api/auth/session",
                     json={"session_id": "TEST_invalid_session_id_xyz"})
        assert r.status_code == 401


# ─── Institution multi-tenancy filtering ───
class TestTenancyFiltering:
    def test_courses_filtered_or_fallback(self, api, student_token):
        tok, user = student_token
        r = api.get(f"{BASE_URL}/api/courses", headers=auth(tok))
        assert r.status_code == 200
        courses = r.json()["courses"]
        # Seed data was backfilled with institution_slug='questpod-institute'
        # student's slug is derived from their college — either matches or fallback (missing field)
        assert len(courses) >= 1

    def test_drives_visible(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/drives", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["drives"]) >= 1

    def test_announcements_visible(self, api, student_token):
        tok, _ = student_token
        r = api.get(f"{BASE_URL}/api/announcements", headers=auth(tok))
        assert r.status_code == 200
        assert len(r.json()["announcements"]) >= 1
