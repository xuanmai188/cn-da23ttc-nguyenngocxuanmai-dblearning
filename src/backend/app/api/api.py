from fastapi import APIRouter

from app.api.endpoints import auth, learning, quiz, recommendation, admin, student_survey, reports, study_plan, gamification, community, system

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(learning.router, prefix="/learning", tags=["learning"])
api_router.include_router(quiz.router, prefix="/quiz", tags=["quiz"])
api_router.include_router(recommendation.router, prefix="/recommendations", tags=["recommendations"])
api_router.include_router(study_plan.router, prefix="/study-plan", tags=["study-plan"])
api_router.include_router(gamification.router, prefix="/gamification", tags=["gamification"])
api_router.include_router(community.router, prefix="/community", tags=["community"])
api_router.include_router(system.router, prefix="/system", tags=["system"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
api_router.include_router(student_survey.router, prefix="/survey", tags=["survey"])

api_router.include_router(reports.router, prefix="/admin/reports", tags=["reports"])
