from collections import defaultdict
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models.models import (
    LearningSession,
    QuizResult,
    LearningProfile,
    Topic,
    LearningItem,
    FlashcardLog,
    Flashcard,
    Quiz,
)


def update_user_profile(db: Session, user_id: int):
    """
    Xây dựng/cập nhật Learning Profile dựa trên lịch sử học, Flashcard và kết quả kiểm tra.
    """
    # 1. Thu thập dữ liệu
    sessions = db.query(LearningSession).filter(LearningSession.user_id == user_id).all()
    quiz_results = db.query(QuizResult).filter(QuizResult.user_id == user_id).all()
    flashcard_logs = db.query(FlashcardLog).filter(FlashcardLog.user_id == user_id).all()

    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()

    # Nếu user chưa có bất kỳ hoạt động học tập nào -> Chuỗi học tập = 0
    if len(sessions) == 0 and len(quiz_results) == 0 and len(flashcard_logs) == 0:
        if profile:
            profile.learning_streak = 0
            profile.active_dates = []
            db.commit()
            return profile

    # Khởi tạo dữ liệu thống kê
    topic_scores = defaultdict(float)
    topic_weights = defaultdict(float)
    difficulty_counts = {"beginner": 0, "intermediate": 0, "advanced": 0}
    total_hours = 0.0
    total_completed = 0

    # 2. Phân tích kết quả Quiz (Trọng số cao: 0.60)
    # Ưu tiên kết quả mới nhất của từng chủ đề để phản ánh chính xác tiến bộ khi học viên thi lại
    latest_quiz_by_topic = {}
    passed_quiz_item_ids = set()
    for result in sorted(quiz_results, key=lambda r: (r.taken_at or datetime.min, r.id)):
        quiz = result.quiz
        if quiz and quiz.item:
            tid = str(quiz.item.topic_id)
            latest_quiz_by_topic[tid] = result
            if result.is_passed:
                passed_quiz_item_ids.add(quiz.item_id)

    for tid, latest_res in latest_quiz_by_topic.items():
        normalized_score = latest_res.score / 100.0
        topic_scores[tid] += normalized_score * 0.60
        topic_weights[tid] += 0.60

    # 3. Phân tích Lịch sử Học (Trọng số trung bình: 0.25)
    unique_sessions = {}
    for session in sessions:
        if session.item_id not in unique_sessions or session.id > unique_sessions[session.item_id].id:
            unique_sessions[session.item_id] = session

    completed_item_ids = set(passed_quiz_item_ids)
    for session in unique_sessions.values():
        total_hours += (session.duration_seconds or 0) / 3600.0
        if session.status == "completed":
            completed_item_ids.add(session.item_id)

        item = session.item
        if item:
            topic_id = str(item.topic_id)
            if item.difficulty in difficulty_counts:
                difficulty_counts[item.difficulty] += 1

            completion_score = (session.completion_rate or 0.0) * 0.25
            topic_scores[topic_id] += completion_score
            topic_weights[topic_id] += 0.25

    total_completed = len(completed_item_ids)

    # 3.5. Phân tích lịch sử ôn tập Flashcard (Trọng số bổ trợ: 0.15)
    fc_topic_total = defaultdict(int)
    fc_topic_correct = defaultdict(int)
    for fl in flashcard_logs:
        if fl.flashcard and fl.flashcard.item:
            tid = str(fl.flashcard.item.topic_id)
            fc_topic_total[tid] += 1
            if fl.result == "correct":
                fc_topic_correct[tid] += 1

    for tid, total_cnt in fc_topic_total.items():
        if total_cnt > 0:
            acc = fc_topic_correct[tid] / total_cnt
            topic_scores[tid] += acc * 0.15
            topic_weights[tid] += 0.15

    # 4. Tính toán Topic Mastery (Mức độ thành thạo của học viên theo từng chủ đề)
    final_topic_scores = {}
    for t_id, raw_score in topic_scores.items():
        if topic_weights[t_id] > 0:
            final_topic_scores[t_id] = round(min(1.0, raw_score / topic_weights[t_id]), 2)

    # Giữ lại điểm khởi đầu từ khảo sát cho các chủ đề chưa có tương tác học
    if profile and profile.topic_scores:
        for t_id, prev_score in profile.topic_scores.items():
            if t_id not in final_topic_scores:
                final_topic_scores[t_id] = prev_score

    # Tính average quiz score
    avg_score = 0.0
    if len(quiz_results) > 0:
        avg_score = round(sum(r.score for r in quiz_results) / len(quiz_results), 1)

    # 5. Xác định Preferred Difficulty dựa trên năng lực thực tế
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

    # 6. Xây dựng Profile Vector phản ánh 'CẦN HỌC' (Learning Need)
    topic_quiz_status = {}
    for qr in quiz_results:
        if qr.quiz and qr.quiz.item:
            t_id = str(qr.quiz.item.topic_id)
            if t_id not in topic_quiz_status or (qr.taken_at and qr.taken_at > topic_quiz_status[t_id]["taken_at"]):
                topic_quiz_status[t_id] = {
                    "score": qr.score,
                    "is_passed": qr.is_passed,
                    "taken_at": qr.taken_at or datetime.min,
                }

    all_topics = db.query(Topic).order_by(Topic.id).all()
    profile_vector = []

    for t in all_topics:
        tid = str(t.id)
        mastery = final_topic_scores.get(tid, 0.0)

        if tid in topic_quiz_status:
            q_info = topic_quiz_status[tid]
            if not q_info["is_passed"] or q_info["score"] < 60:
                need_score = round(1.0 + (0.6 - (q_info["score"] / 100.0)) * 0.5, 2)
            elif q_info["score"] >= 80:
                need_score = max(0.20, round(1.0 - mastery, 2))
            else:
                need_score = 0.70
        elif mastery > 0:
            need_score = 0.85
        elif profile and profile.topic_scores and tid in profile.topic_scores and profile.topic_scores[tid] > 0:
            need_score = 0.95
        else:
            need_score = 0.50

        profile_vector.append(need_score)

    # 6.5. Tính toán Chuỗi học tập (Learning Streak) theo múi giờ Việt Nam (GMT+7)
    VN_OFFSET = timedelta(hours=7)
    today_vn = (datetime.utcnow() + VN_OFFSET).date()
    activity_dates = set()

    if profile and getattr(profile, "active_dates", None):
        for d_str in profile.active_dates:
            try:
                activity_dates.add(datetime.strptime(d_str, "%Y-%m-%d").date())
            except Exception:
                pass

    for session in sessions:
        if session.started_at:
            activity_dates.add((session.started_at + VN_OFFSET).date())
        if session.ended_at:
            activity_dates.add((session.ended_at + VN_OFFSET).date())

    for qr in quiz_results:
        if qr.taken_at:
            activity_dates.add((qr.taken_at + VN_OFFSET).date())

    for fl in flashcard_logs:
        if fl.answered_at:
            activity_dates.add((fl.answered_at + VN_OFFSET).date())

    sorted_dates = sorted(list(activity_dates), reverse=True)
    current_streak = 0
    if sorted_dates:
        if sorted_dates[0] == today_vn or sorted_dates[0] == today_vn - timedelta(days=1):
            current_streak = 1
            curr_date = sorted_dates[0]
            for i in range(1, len(sorted_dates)):
                if sorted_dates[i] == curr_date - timedelta(days=1):
                    current_streak += 1
                    curr_date = sorted_dates[i]
                else:
                    break

    # 7. Cập nhật DB
    if not profile:
        profile = LearningProfile(user_id=user_id)
        db.add(profile)

    profile.topic_scores = final_topic_scores
    profile.difficulty_distribution = difficulty_counts
    profile.preferred_difficulty = preferred_diff
    profile.profile_vector = profile_vector
    profile.total_study_hours = round(total_hours, 2)
    profile.total_items_completed = total_completed
    profile.total_quizzes_taken = len(quiz_results)
    profile.avg_quiz_score = avg_score
    profile.learning_streak = current_streak
    profile.active_dates = [str(d) for d in sorted_dates[:60]]

    db.commit()
    db.refresh(profile)
    return profile


def get_topic_mastery_breakdown(db: Session, user_id: int, profile: LearningProfile = None):
    """
    Phân tích năng lực chi tiết theo từng chủ đề (Mục 1 & Mục 2):
    - Trạng thái: mastered (Đã nắm vững), in_progress (Đang học), weak (Cần ôn tập), not_started (Chưa học)
    - Đánh giá điều kiện kiến thức tiên quyết (prerequisite_topic_ids)
    """
    if not profile:
        profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()

    topics = db.query(Topic).filter(Topic.is_active == True).order_by(Topic.order_index, Topic.id).all()
    items = db.query(LearningItem).filter(LearningItem.is_active == True).all()
    sessions = db.query(LearningSession).filter(LearningSession.user_id == user_id).all()
    quiz_results = db.query(QuizResult).filter(QuizResult.user_id == user_id).all()
    flashcard_logs = db.query(FlashcardLog).filter(FlashcardLog.user_id == user_id).all()

    topic_map = {t.id: t for t in topics}
    items_by_topic = defaultdict(list)
    for it in items:
        items_by_topic[it.topic_id].append(it)

    session_by_item = {}
    for s in sessions:
        if s.item_id not in session_by_item or s.id > session_by_item[s.item_id].id:
            session_by_item[s.item_id] = s

    quiz_scores_by_topic = defaultdict(list)
    latest_quiz_by_topic = {}
    passed_quiz_item_ids = set()
    for qr in sorted(quiz_results, key=lambda r: (r.taken_at or datetime.min, r.id)):
        if qr.quiz and qr.quiz.item:
            tid = qr.quiz.item.topic_id
            quiz_scores_by_topic[tid].append(qr.score)
            latest_quiz_by_topic[tid] = qr
            if qr.is_passed:
                passed_quiz_item_ids.add(qr.quiz.item_id)

    fc_total_by_topic = defaultdict(int)
    fc_correct_by_topic = defaultdict(int)
    for fl in flashcard_logs:
        if fl.flashcard and fl.flashcard.item:
            tid = fl.flashcard.item.topic_id
            fc_total_by_topic[tid] += 1
            if fl.result == "correct":
                fc_correct_by_topic[tid] += 1

    # Bước 1: Tính điểm thành thạo và trạng thái từng chủ đề
    mastery_by_topic = {}
    for t in topics:
        t_items = items_by_topic.get(t.id, [])
        total_items = len(t_items)
        completed_items = 0
        in_progress_items = 0

        for it in t_items:
            sess = session_by_item.get(it.id)
            if (sess and sess.status == "completed") or (it.id in passed_quiz_item_ids):
                completed_items += 1
            elif sess and sess.status == "in_progress":
                in_progress_items += 1

        q_scores = quiz_scores_by_topic.get(t.id, [])
        latest_qr = latest_quiz_by_topic.get(t.id)
        latest_quiz_score = round(float(latest_qr.score), 1) if latest_qr else None
        quiz_avg = round(sum(q_scores) / len(q_scores), 1) if q_scores else None
        # Khi tính năng lực hiện tại, ưu tiên điểm lần thi gần nhất (giúp thoát trạng thái yếu ngay khi thi lại đạt)
        effective_quiz_score = latest_quiz_score if latest_quiz_score is not None else quiz_avg
        fc_total = fc_total_by_topic.get(t.id, 0)
        fc_acc = round((fc_correct_by_topic.get(t.id, 0) / fc_total) * 100.0, 1) if fc_total > 0 else None

        has_interaction = completed_items > 0 or in_progress_items > 0 or len(q_scores) > 0 or fc_total > 0

        # Tính điểm mastery thực tế (0.0 -> 1.0)
        if not has_interaction:
            mastery_score = 0.0
        else:
            weighted_sum = 0.0
            weight_total = 0.0
            if effective_quiz_score is not None:
                weighted_sum += (effective_quiz_score / 100.0) * 0.60
                weight_total += 0.60
            if total_items > 0:
                weighted_sum += (completed_items / total_items) * 0.30
                weight_total += 0.30
            if fc_acc is not None:
                weighted_sum += (fc_acc / 100.0) * 0.10
                weight_total += 0.10
            mastery_score = round(weighted_sum / weight_total, 2) if weight_total > 0 else 0.0

        mastery_percent = int(round(mastery_score * 100))

        # Phân loại trạng thái năng lực dựa trên kết quả gần nhất (tránh kẹt 'weak' vĩnh viễn sau khi đã thi lại đạt)
        latest_failed = latest_qr is not None and (not latest_qr.is_passed or latest_qr.score < 60)
        if not has_interaction:
            status = "not_started"
            status_label = "Chưa học"
        elif latest_failed or (effective_quiz_score is not None and effective_quiz_score < 60):
            status = "weak"
            status_label = "Cần ôn tập"
        elif mastery_percent >= 80 and (total_items == 0 or completed_items >= max(1, total_items // 2)):
            status = "mastered"
            status_label = "Đã nắm vững"
        else:
            status = "in_progress"
            status_label = "Đang học"

        mastery_by_topic[t.id] = {
            "topic_id": t.id,
            "topic_name": t.name,
            "slug": t.slug,
            "order_index": t.order_index or 0,
            "mastery_score": mastery_score,
            "mastery_percent": mastery_percent,
            "status": status,
            "status_label": status_label,
            "total_items": total_items,
            "completed_items": completed_items,
            "in_progress_items": in_progress_items,
            "quiz_avg_score": quiz_avg,
            "quiz_attempts": len(q_scores),
            "flashcard_accuracy": fc_acc,
            "prerequisite_topic_ids": t.prerequisite_topic_ids or [],
            "prerequisites_met": True,
            "missing_prerequisites": [],
            "missing_prerequisite_details": [],
        }

    # Bước 2: Đánh giá kiến thức tiên quyết (đạt khi chủ đề tiên quyết đã hoàn thành >= 1 bài không bị yếu hoặc mastery >= 50%)
    results = []
    for t in topics:
        entry = mastery_by_topic[t.id]
        missing = []
        missing_details = []
        for prereq_id in entry["prerequisite_topic_ids"]:
            prereq_info = mastery_by_topic.get(prereq_id)
            if not prereq_info:
                continue
            prereq_ok = (prereq_info["completed_items"] >= 1 and prereq_info["status"] != "weak") or prereq_info["mastery_percent"] >= 50
            if not prereq_ok:
                missing.append(prereq_info["topic_name"])
                if prereq_info["completed_items"] == 0:
                    hint = "Chưa học bài nào — hãy hoàn thành ít nhất 1 bài học trong chủ đề này để mở khóa."
                else:
                    hint = (
                        f"Hiện đang ở mức cần ôn tập ({prereq_info['mastery_percent']}%) — "
                        "cần ôn tập hoặc cải thiện điểm Quiz để đạt độ thành thạo ≥ 50%."
                    )
                missing_details.append({
                    "topic_id": prereq_info["topic_id"],
                    "topic_name": prereq_info["topic_name"],
                    "mastery_percent": prereq_info["mastery_percent"],
                    "completed_items": prereq_info["completed_items"],
                    "total_items": prereq_info["total_items"],
                    "status": prereq_info["status"],
                    "requirement_hint": hint,
                })

        entry["prerequisites_met"] = len(missing) == 0
        entry["missing_prerequisites"] = missing
        entry["missing_prerequisite_details"] = missing_details
        results.append(entry)

    return results
