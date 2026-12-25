from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, or_, and_
from typing import Optional, List, Dict
from datetime import datetime, timedelta
import json

from app.api import deps
from app.models.models import (
    User, LearningSession, LearningItem, Topic, QuizResult, Quiz,
    Recommendation, Survey, SurveyAttempt, SurveyAnswer, SurveyQuestion, SurveyOption
)

router = APIRouter()

def parse_date(date_str: Optional[str], is_end: bool = False) -> Optional[datetime]:
    if not date_str:
        return None
    try:
        dt = datetime.fromisoformat(date_str.replace("Z", "+00:00")).replace(tzinfo=None)
        if is_end and len(date_str) <= 10:
            dt = dt.replace(hour=23, minute=59, second=59, microsecond=999999)
        return dt
    except Exception:
        try:
            dt = datetime.strptime(date_str[:10], "%Y-%m-%d")
            if is_end:
                dt = dt.replace(hour=23, minute=59, second=59, microsecond=999999)
            return dt
        except Exception:
            return None

def apply_filters(query, model, date_column, start_date: Optional[str], end_date: Optional[str]):
    start_dt = parse_date(start_date, is_end=False)
    end_dt = parse_date(end_date, is_end=True)
    if start_dt:
        query = query.filter(date_column >= start_dt)
    if end_dt:
        query = query.filter(date_column <= end_dt)
    return query

# --- 1. LEARNING ACTIVITY REPORT ---
@router.get("/learning-activity")
def get_learning_activity(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    topic_id: Optional[int] = None,
    item_type: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
):
    q = (
        db.query(LearningSession)
        .join(LearningItem, LearningSession.item_id == LearningItem.id)
        .join(User, User.id == LearningSession.user_id)
        .filter(User.role == "student")
    )
    q = apply_filters(q, LearningSession, LearningSession.started_at, start_date, end_date)
    
    if topic_id:
        q = q.filter(LearningItem.topic_id == topic_id)
    if item_type:
        q = q.filter(LearningItem.content_type == item_type)
        
    sessions = q.all()
    
    total_views = len(sessions)
    total_completed = len([s for s in sessions if s.status == "completed"])
    completion_rate = round((total_completed / total_views * 100) if total_views > 0 else 0, 1)
    active_students = len(set([s.user_id for s in sessions]))

    # Daily Timeline
    timeline_dict = {}
    for s in sessions:
        if s.started_at:
            d_str = s.started_at.strftime("%Y-%m-%d")
            display_d = s.started_at.strftime("%d/%m")
            if d_str not in timeline_dict:
                timeline_dict[d_str] = {"date": d_str, "display_date": display_d, "views": 0, "completed": 0}
            timeline_dict[d_str]["views"] += 1
            if s.status == "completed":
                timeline_dict[d_str]["completed"] += 1

    timeline = sorted(list(timeline_dict.values()), key=lambda x: x["date"])

    # Topic Activities
    topics_dict = {}
    for s in sessions:
        item = db.query(LearningItem).filter(LearningItem.id == s.item_id).first()
        topic = db.query(Topic).filter(Topic.id == item.topic_id).first() if item and item.topic_id else None
        t_id = topic.id if topic else 0
        t_name = topic.name if topic else "Chung"
        if t_id not in topics_dict:
            topics_dict[t_id] = {
                "topic_id": t_id,
                "topic_name": t_name,
                "views": 0,
                "completed": 0
            }
        topics_dict[t_id]["views"] += 1
        if s.status == "completed":
            topics_dict[t_id]["completed"] += 1

    topic_activities = list(topics_dict.values())
    for t in topic_activities:
        t["completion_rate"] = round((t["completed"] / t["views"] * 100) if t["views"] > 0 else 0, 1)
    topic_activities.sort(key=lambda x: x["views"], reverse=True)

    # Details by Content Item
    details_dict = {}
    for s in sessions:
        item = db.query(LearningItem).filter(LearningItem.id == s.item_id).first()
        topic = db.query(Topic).filter(Topic.id == item.topic_id).first() if item and item.topic_id else None
        key = item.id
        if key not in details_dict:
            details_dict[key] = {
                "id": item.id,
                "title": item.title,
                "topic": topic.name if topic else "Chung",
                "type": item.content_type,
                "views": 0,
                "completed": 0
            }
        details_dict[key]["views"] += 1
        if s.status == "completed":
            details_dict[key]["completed"] += 1
            
    details_list = list(details_dict.values())
    for d in details_list:
        d["completion_rate"] = round((d["completed"] / d["views"] * 100) if d["views"] > 0 else 0, 1)
    details_list.sort(key=lambda x: x["views"], reverse=True)

    distribution = {
        "document": len([d for d in details_list if d["type"] == "document"]),
        "quiz": len([d for d in details_list if d["type"] == "quiz"]),
        "flashcard": len([d for d in details_list if d["type"] in ("flashcard", "flashcard_set")])
    }

    return {
        "summary": {
            "total_views": total_views,
            "total_completed": total_completed,
            "completion_rate": completion_rate,
            "active_students": active_students,
            "distribution": distribution
        },
        "timeline": timeline,
        "topic_activities": topic_activities,
        "details": details_list
    }

# --- 2. LEARNING RESULTS REPORT ---
@router.get("/learning-results")
def get_learning_results(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    topic_id: Optional[int] = None,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
):
    q = db.query(QuizResult).join(Quiz, QuizResult.quiz_id == Quiz.id).join(LearningItem, Quiz.item_id == LearningItem.id)
    q = apply_filters(q, QuizResult, QuizResult.taken_at, start_date, end_date)
    
    if topic_id:
        q = q.filter(LearningItem.topic_id == topic_id)
        
    results = q.all()
    
    total_attempts = len(results)
    avg_score = round(sum([r.score for r in results]) / total_attempts if total_attempts > 0 else 0, 1)
    total_passed = len([r for r in results if r.is_passed])
    pass_rate = round((total_passed / total_attempts * 100) if total_attempts > 0 else 0, 1)
    total_students = len(set([r.user_id for r in results]))

    # Score Distribution
    score_buckets = [
        {"grade": "< 50", "label": "Chưa đạt (< 50)", "count": 0, "color": "#ef4444"},
        {"grade": "50 - 69", "label": "Trung bình (50-69)", "count": 0, "color": "#f59e0b"},
        {"grade": "70 - 84", "label": "Khá (70-84)", "count": 0, "color": "#3b82f6"},
        {"grade": "85 - 100", "label": "Giỏi (85-100)", "count": 0, "color": "#10b981"}
    ]
    for r in results:
        sc = r.score or 0
        if sc < 50:
            score_buckets[0]["count"] += 1
        elif sc < 70:
            score_buckets[1]["count"] += 1
        elif sc < 85:
            score_buckets[2]["count"] += 1
        else:
            score_buckets[3]["count"] += 1

    # Topic details
    details_dict = {}
    for r in results:
        quiz = db.query(Quiz).filter(Quiz.id == r.quiz_id).first()
        item = db.query(LearningItem).filter(LearningItem.id == quiz.item_id).first() if quiz else None
        topic = db.query(Topic).filter(Topic.id == item.topic_id).first() if item and item.topic_id else None
        topic_name = topic.name if topic else "Chung"
        
        if topic_name not in details_dict:
            details_dict[topic_name] = {
                "topic": topic_name,
                "attempts": 0,
                "total_score": 0,
                "passed": 0,
                "unique_students": set()
            }
        details_dict[topic_name]["attempts"] += 1
        details_dict[topic_name]["total_score"] += r.score
        if r.is_passed:
            details_dict[topic_name]["passed"] += 1
        details_dict[topic_name]["unique_students"].add(r.user_id)
        
    details_list = []
    for t_name, d in details_dict.items():
        details_list.append({
            "topic": t_name,
            "students_count": len(d["unique_students"]),
            "attempts": d["attempts"],
            "avg_score": round(d["total_score"] / d["attempts"], 1) if d["attempts"] > 0 else 0,
            "pass_rate": round(d["passed"] / d["attempts"] * 100, 1) if d["attempts"] > 0 else 0
        })
        
    details_list.sort(key=lambda x: x["attempts"], reverse=True)
    
    return {
        "summary": {
            "avg_score": avg_score,
            "total_attempts": total_attempts,
            "pass_rate": pass_rate,
            "total_students": total_students
        },
        "score_distribution": score_buckets,
        "details": details_list
    }

# --- 3. RECOMMENDATIONS REPORT ---
@router.get("/recommendations")
def get_recommendation_reports(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    topic_id: Optional[int] = None,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
):
    q = (
        db.query(Recommendation)
        .join(User, User.id == Recommendation.user_id)
        .filter(User.role == "student")
    )
    q = apply_filters(q, Recommendation, Recommendation.generated_at, start_date, end_date)
    
    recs = q.all()
    
    if topic_id:
        recs = [r for r in recs if db.query(LearningItem).filter(LearningItem.id == r.item_id, LearningItem.topic_id == topic_id).first()]

    total_recs = len(recs)
    clicked_recs = len([r for r in recs if r.is_clicked])
    click_rate = round((clicked_recs / total_recs * 100) if total_recs > 0 else 0, 1)
    avg_score = round(sum([r.score for r in recs]) / total_recs if total_recs > 0 else 0, 2)
    
    # Tính chính xác phễu chuyển đổi trên TOÀN BỘ danh sách gợi ý (không cắt ở 150 dòng hiển thị)
    clicked_pairs = {(r.user_id, r.item_id) for r in recs if r.is_clicked}
    session_status_map = {}
    if clicked_pairs:
        clicked_user_ids = list({u_id for u_id, _ in clicked_pairs})
        for sess_row in (
            db.query(LearningSession.user_id, LearningSession.item_id, LearningSession.status)
            .filter(LearningSession.user_id.in_(clicked_user_ids))
            .all()
        ):
            key_pair = (sess_row[0], sess_row[1])
            if key_pair in clicked_pairs:
                prev_st = session_status_map.get(key_pair)
                if sess_row[2] == "completed" or prev_st is None:
                    session_status_map[key_pair] = sess_row[2]

    started_recs = sum(1 for r in recs if r.is_clicked and (r.user_id, r.item_id) in session_status_map)
    completed_recs = sum(1 for r in recs if r.is_clicked and session_status_map.get((r.user_id, r.item_id)) == "completed")

    details_list = []
    for r in sorted(recs, key=lambda x: x.generated_at, reverse=True)[:150]:
        user = db.query(User).filter(User.id == r.user_id).first()
        item = db.query(LearningItem).filter(LearningItem.id == r.item_id).first()
        topic = db.query(Topic).filter(Topic.id == item.topic_id).first() if item and item.topic_id else None

        sess_st = session_status_map.get((r.user_id, r.item_id)) if r.is_clicked else None

        interaction_status = "Chưa tương tác"
        if r.is_clicked:
            if sess_st == "completed":
                interaction_status = "Đã hoàn thành"
            elif sess_st == "in_progress":
                interaction_status = "Đang học"
            else:
                interaction_status = "Đã nhấp"

        details_list.append({
            "id": r.id,
            "user_name": user.full_name if user else f"User #{r.user_id}",
            "item_title": item.title if item else "Unknown",
            "item_type": item.content_type if item else "Unknown",
            "topic": topic.name if topic else "Chung",
            "score": round(r.score, 2),
            "is_clicked": r.is_clicked,
            "interaction_status": interaction_status,
            "generated_at": r.generated_at.strftime("%d/%m/%Y %H:%M") if r.generated_at else ""
        })

    funnel = {
        "recommended": total_recs,
        "clicked": clicked_recs,
        "started": started_recs,
        "completed": completed_recs
    }

    return {
        "summary": {
            "total_recs": total_recs,
            "total_students": len(set([r.user_id for r in recs])),
            "clicked_recs": clicked_recs,
            "click_rate": click_rate,
            "avg_score": avg_score
        },
        "funnel": funnel,
        "details": details_list
    }

# --- 4. SURVEYS REPORT ---
@router.get("/surveys")
def get_survey_reports(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
):
    survey = db.query(Survey).filter(Survey.is_active == True).first()
    if not survey:
        survey = db.query(Survey).order_by(Survey.id.desc()).first()
        
    if not survey:
        return {"summary": {}, "details": [], "knowledge_score_distribution": [], "interest_distribution": []}
        
    q = db.query(SurveyAttempt).filter(SurveyAttempt.survey_id == survey.id, SurveyAttempt.status == "completed")
    q = apply_filters(q, SurveyAttempt, SurveyAttempt.completed_at, start_date, end_date)
    
    attempts = q.all()
    total_users = db.query(User).filter(User.role == "student").count()
    completed = len(attempts)
    pending = max(0, total_users - completed)
    completion_rate = round((completed / total_users * 100) if total_users > 0 else 0, 1)

    # Knowledge score distribution
    score_counts = {}
    for att in attempts:
        sc = int(att.total_score or 0)
        label = f"{sc} điểm"
        score_counts[label] = score_counts.get(label, 0) + 1
    
    knowledge_score_distribution = [{"score_label": k, "count": v} for k, v in sorted(score_counts.items())]

    # Topics of interest distribution
    interest_counts = {}
    for att in attempts:
        answers = db.query(SurveyAnswer).filter(SurveyAnswer.attempt_id == att.id).all()
        for a in answers:
            sq = db.query(SurveyQuestion).filter(SurveyQuestion.id == a.question_id).first()
            if sq and sq.category == "interest":
                opt = db.query(SurveyOption).filter(SurveyOption.id == a.option_id).first()
                if opt:
                    interest_counts[opt.content] = interest_counts.get(opt.content, 0) + 1

    interest_distribution = [{"topic": k, "count": v} for k, v in sorted(interest_counts.items(), key=lambda x: x[1], reverse=True)]

    # Student survey details list
    details_list = []
    for att in attempts:
        user = db.query(User).filter(User.id == att.user_id).first()
        answers = db.query(SurveyAnswer).filter(SurveyAnswer.attempt_id == att.id).all()
        
        interest = []
        goal = []
        self_assessment = []
        full_qa = []
        knowledge_score = att.total_score or 0
        
        for a in answers:
            sq = db.query(SurveyQuestion).filter(SurveyQuestion.id == a.question_id).first()
            if not sq: continue
            
            val = a.text_value or ""
            if a.option_id:
                opt = db.query(SurveyOption).filter(SurveyOption.id == a.option_id).first()
                if opt:
                    val = opt.content
                    
            if sq.category == "interest":
                interest.append(val)
            elif sq.category == "goal":
                goal.append(val)
            elif sq.category == "self_assessment":
                self_assessment.append(val)
                
            full_qa.append({
                "question": sq.content,
                "category": sq.category,
                "answer": val
            })
                
        details_list.append({
            "id": att.id,
            "user_id": user.id if user else None,
            "user_name": user.full_name if user else f"User #{att.user_id}",
            "knowledge_score": knowledge_score,
            "self_assessment": ", ".join(self_assessment) if self_assessment else "Chưa đánh giá",
            "interests": ", ".join(interest) if interest else "Không có",
            "goals": ", ".join(goal) if goal else "Không có",
            "completed_at": att.completed_at.strftime("%d/%m/%Y %H:%M") if att.completed_at else "",
            "qa_list": full_qa
        })

    return {
        "summary": {
            "total_users": total_users,
            "completed": completed,
            "pending": pending,
            "completion_rate": completion_rate
        },
        "knowledge_score_distribution": knowledge_score_distribution,
        "interest_distribution": interest_distribution,
        "details": details_list
    }
