import json
from sqlalchemy.orm import Session
from collections import defaultdict
from app.models.models import LearningSession, QuizResult, LearningProfile, Topic, LearningItem, FlashcardLog
import numpy as np

def update_user_profile(db: Session, user_id: int):
    """
    Xây dựng/cập nhật Learning Profile dựa trên lịch sử học và kết quả kiểm tra.
    """
    # 1. Thu thập dữ liệu
    sessions = db.query(LearningSession).filter(LearningSession.user_id == user_id).all()
    quiz_results = db.query(QuizResult).filter(QuizResult.user_id == user_id).all()

    # Nếu user chưa có lịch sử học tập (chưa có session và chưa có quiz) -> Chuỗi học tập LUÔN LUÔN = 0
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()
    if len(sessions) == 0 and len(quiz_results) == 0:
        if profile:
            profile.learning_streak = 0
            profile.active_dates = []
            db.commit()
            return profile
    
    # Khởi tạo dữ liệu thống kê
    topic_scores = defaultdict(float)
    topic_weights = defaultdict(float)
    difficulty_counts = {"beginner": 0, "intermediate": 0, "advanced": 0}
    total_hours = 0
    total_completed = 0
    
    # 2. Phân tích kết quả Quiz (Trọng số cao)
    for result in quiz_results:
        # Lấy topic của quiz này
        quiz = result.quiz
        if quiz and quiz.item:
            topic_id = str(quiz.item.topic_id)
            # Điểm từ 0-1
            normalized_score = result.score / 100.0
            # Trọng số: Bài kiểm tra có trọng số cao (ví dụ: 0.7)
            topic_scores[topic_id] += normalized_score * 0.7
            topic_weights[topic_id] += 0.7

    # 3. Phân tích Lịch sử Học (Trọng số trung bình)
    # Deduplicate sessions by item_id, keeping the latest one
    unique_sessions = {}
    for session in sessions:
        if session.item_id not in unique_sessions or session.id > unique_sessions[session.item_id].id:
            unique_sessions[session.item_id] = session
            
    for session in unique_sessions.values():
        total_hours += session.duration_seconds / 3600.0
        if session.status == "completed":
            total_completed += 1
            
        item = session.item
        if item:
            topic_id = str(item.topic_id)
            difficulty_counts[item.difficulty] += 1
            
            # Điểm hoàn thành học liệu (trọng số 0.3)
            completion_score = session.completion_rate * 0.3
            topic_scores[topic_id] += completion_score
            topic_weights[topic_id] += 0.3

    # 4. Tính toán Topic Mastery (Mức độ thành thạo của học viên)
    final_topic_scores = {}
    for t_id, raw_score in topic_scores.items():
        if topic_weights[t_id] > 0:
            final_topic_scores[t_id] = round(raw_score / topic_weights[t_id], 2)

    # Nếu có điểm khảo sát đầu vào trước đó, giữ lại các chủ đề chưa có tương tác
    if profile and profile.topic_scores:
        for t_id, prev_score in profile.topic_scores.items():
            if t_id not in final_topic_scores:
                final_topic_scores[t_id] = prev_score

    # Tính average quiz score
    avg_score = 0
    if len(quiz_results) > 0:
        avg_score = round(sum(r.score for r in quiz_results) / len(quiz_results), 1)

    # 5. Xác định Preferred Difficulty dựa trên Năng lực thực tế (Competency-Based Adaptation)
    if len(quiz_results) > 0:
        if avg_score >= 80:
            preferred_diff = "advanced"
        elif avg_score >= 60:
            preferred_diff = "intermediate"
        else:
            preferred_diff = "beginner"
    elif sum(difficulty_counts.values()) > 0:
        preferred_diff = max(difficulty_counts, key=difficulty_counts.get)
    elif profile and profile.preferred_difficulty:
        preferred_diff = profile.preferred_difficulty
    else:
        preferred_diff = "beginner"

    # 6. Xây dựng Profile Vector phản ánh 'CẦN HỌC' (Learning Need) thay vì 'ĐÃ GIỎI' (M9)
    # Phân tích kết quả quiz gần nhất theo từng topic để tìm điểm yếu
    topic_quiz_status = {}
    for qr in quiz_results:
        if qr.quiz and qr.quiz.item:
            t_id = str(qr.quiz.item.topic_id)
            if t_id not in topic_quiz_status or qr.taken_at > topic_quiz_status[t_id]['taken_at']:
                topic_quiz_status[t_id] = {'score': qr.score, 'is_passed': qr.is_passed, 'taken_at': qr.taken_at}

    all_topics = db.query(Topic).order_by(Topic.id).all()
    profile_vector = []

    for t in all_topics:
        tid = str(t.id)
        mastery = final_topic_scores.get(tid, 0.0)

        # Định hướng học tập (Pedagogical Learning Need):
        if tid in topic_quiz_status:
            q_info = topic_quiz_status[tid]
            if not q_info['is_passed'] or q_info['score'] < 60:
                # Học viên thi chưa đạt -> Cần học lại rất cao
                need_score = round(1.0 + (0.6 - (q_info['score'] / 100.0)) * 0.5, 2)
            elif q_info['score'] >= 80:
                # Đã làm chủ kiến thức -> Giảm độ ưu tiên học bài cơ bản để nhường cho chủ đề khác
                need_score = max(0.20, round(1.0 - mastery, 2))
            else:
                need_score = 0.70
        elif mastery > 0:
            # Đang học dở lý thuyết
            need_score = 0.85
        elif profile and profile.topic_scores and tid in profile.topic_scores and profile.topic_scores[tid] > 0:
            # Chủ đề quan tâm khi bắt đầu nhưng chưa học
            need_score = 0.95
        else:
            # Chưa học và chưa khảo sát
            need_score = 0.50

        profile_vector.append(need_score)
    # 6.5. Tính toán Chuỗi học tập (Learning Streak) theo múi giờ Việt Nam (GMT+7)
    from datetime import datetime, date, timedelta
    
    VN_OFFSET = timedelta(hours=7)
    today_vn = (datetime.utcnow() + VN_OFFSET).date()
    
    # Thu thập tất cả các ngày có hoạt động học tập (Đọc tài liệu, Làm Quiz, Ôn Flashcard, Đăng nhập học)
    activity_dates = set()
    
    # 0. Lấy các ngày đã từng hoạt động được lưu trước đó
    if profile and getattr(profile, 'active_dates', None):
        for d_str in profile.active_dates:
            try:
                activity_dates.add(datetime.strptime(d_str, "%Y-%m-%d").date())
            except Exception:
                pass
    
    # 1. Từ phiên học tài liệu (LearningSession) - cả thời điểm bắt đầu và kết thúc
    for session in sessions:
        if session.started_at:
            activity_dates.add((session.started_at + VN_OFFSET).date())
        if session.ended_at:
            activity_dates.add((session.ended_at + VN_OFFSET).date())
            
    # 2. Từ kết quả làm bài trắc nghiệm (QuizResult)
    for qr in quiz_results:
        if qr.taken_at:
            activity_dates.add((qr.taken_at + VN_OFFSET).date())
            
    # 3. Từ lượt học thẻ Flashcard (FlashcardLog)
    flashcard_logs = db.query(FlashcardLog).filter(FlashcardLog.user_id == user_id).all()
    for fl in flashcard_logs:
        if fl.answered_at:
            activity_dates.add((fl.answered_at + VN_OFFSET).date())
            
    # Sắp xếp ngày giảm dần
    sorted_dates = sorted(list(activity_dates), reverse=True)
    
    current_streak = 0
    if sorted_dates:
        # Nếu ngày gần nhất là hôm nay hoặc hôm qua (duy trì chuỗi)
        if sorted_dates[0] == today_vn or sorted_dates[0] == today_vn - timedelta(days=1):
            current_streak = 1
            curr_date = sorted_dates[0]
            for i in range(1, len(sorted_dates)):
                if sorted_dates[i] == curr_date - timedelta(days=1):
                    current_streak += 1
                    curr_date = sorted_dates[i]
                else:
                    break
        else:
            # Đã quá 1 ngày không phát sinh hoạt động học tập -> Chuỗi về 0
            current_streak = 0
    else:
        current_streak = 0

    # 7. Cập nhật DB
    if not profile:
        profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()
    if not profile:
        profile = LearningProfile(user_id=user_id)
        db.add(profile)
        
    profile.topic_scores = final_topic_scores
    profile.difficulty_distribution = difficulty_counts
    profile.preferred_difficulty = preferred_diff
    profile.profile_vector = profile_vector
    profile.total_study_hours = total_hours
    profile.total_items_completed = total_completed
    profile.total_quizzes_taken = len(quiz_results)
    profile.avg_quiz_score = avg_score
    profile.learning_streak = current_streak
    profile.active_dates = [str(d) for d in sorted_dates[:60]]
    
    db.commit()
    return profile
