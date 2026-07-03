# QuestPodAI — Product Requirements

## Overview
QuestPodAI is a role-aware (Student / Teacher / Admin) academic intelligence platform covering the full student lifecycle: Admit → Teach → Track → Coach → Place.

## Tech stack
- Frontend: React Native (Expo SDK 54) with expo-router
- Backend: FastAPI + MongoDB (motor)
- Auth: Emergent-managed Google OAuth + demo quick-login
- AI: Emergent Universal LLM key (OpenAI gpt-4o-mini via emergentintegrations)

## Modules shipped (v1)
1. Auth — Google OAuth + demo login + profile completion (role/college/department)
2. Role-aware bottom tabs — Student (5), Teacher (5), Admin (4)
3. Dashboards — role-aware home with stats, AI coach card, announcements, quick actions
4. Courses — enroll, browse, view modules & quizzes
5. Marks — teacher entry, student view, exam creation, grade badges
6. Attendance — teacher marking with P/L/A, session storage
7. Quizzes — full attempt flow with timer, results, review
8. AI Hub — 6 tools: Academic Coach, Mock Interview, Resume Builder, Aptitude, Chatbot, Quiz Practice
9. Placement Portal — job board, one-tap apply, match score
10. Timetable — weekly grid view
11. Leaves — student apply, admin approve/reject
12. Announcements — feed + create (teacher/admin)
13. Analytics — admin KPI dashboard
14. Users — admin user list with filters
15. Notifications — feed with read/unread
16. Academic Report — student PDF-style report with grade + AI insights
17. Profile — role-aware profile, XP, streaks, logout

## Design system
Indigo #4F46E5 primary, Violet #7C3AED accent, Teal #0D9488, M3 style, DM Sans, glassmorphism on hero.

## AI touchpoints (all via Emergent Universal Key, OpenAI gpt-4o-mini)
- `/ai/coach` — study plan + weak subjects + predictions
- `/ai/interview-eval` — evaluates answers with strengths/improvements/model
- `/ai/quiz-generate` — generates MCQs on any topic
- `/ai/resume-analyze` — ATS score + skill gaps
- `/ai/chatbot` — general assistant with user context

## Mocked / deferred
- Razorpay payments (mocked — no payment gateway integrated per user's request)
- Real Google OAuth requires a browser session; demo login works out of the box.
