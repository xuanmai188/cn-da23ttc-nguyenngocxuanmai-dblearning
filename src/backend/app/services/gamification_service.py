"""Gamification Engine: Điểm thưởng, Danh hiệu, Cấp độ, Ghi nhận tiến bộ, Hỗ trợ người học yếu & Bảng xếp hạng (Mục 16-22, 40)."""
from collections import defaultdict
from datetime import datetime, timedelta
from sqlalchemy import func, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from app.core.cache import cache_get_json, cache_set_json, cache_delete_prefix

from app.models.models import (
    User,
    Topic,
    LearningItem,
    LearningSession,
    Quiz,
    QuizResult,
    LearningProfile,
    PointRule,
    PointTransaction,
    Badge,
    UserBadge,
    Notification,
)
from app.ml.profile_builder import get_topic_mastery_breakdown

LEVEL_TIERS = [
    (1, "Tân binh CSDL", 0),
    (2, "Người khám phá Dữ liệu", 150),
    (3, "Thực tập sinh SQL", 350),
    (4, "Kỹ sư Truy vấn", 650),
    (5, "Kiến trúc sư Lược đồ", 1050),
    (6, "Chuyên gia Tối ưu", 1600),
    (7, "Bậc thầy Cơ sở Dữ liệu", 2300),
]


def compute_level_info(total_points: int) -> dict:
    current = LEVEL_TIERS[0]
    next_tier = None
    for idx, tier in enumerate(LEVEL_TIERS):
        if total_points >= tier[2]:
            current = tier
            next_tier = LEVEL_TIERS[idx + 1] if idx + 1 < len(LEVEL_TIERS) else None
        else:
            break

    if next_tier:
        span = max(1, next_tier[2] - current[2])
        gained = max(0, total_points - current[2])
        progress = round(min(100.0, (gained / span) * 100.0), 1)
        points_to_next = max(0, next_tier[2] - total_points)
        next_min = next_tier[2]
    else:
        progress = 100.0
        points_to_next = 0
        next_min = None

    return {
        "level": current[0],
        "title": current[1],
        "current_points": total_points,
        "current_level_min": current[2],
        "next_level_min": next_min,
        "points_to_next": points_to_next,
        "progress_percent": progress,
    }


def _award_points_once(
    db: Session,
    existing_refs: set,
    rules_map: dict,
    user_id: int,
    rule_key: str,
    reason: str,
    reference_key: str,
    custom_points: int = None,
    created_at: datetime = None,
) -> int:
    """Cộng điểm 1 lần duy nhất cho mỗi reference_key (chống gian lận cày điểm)."""
    if reference_key in existing_refs:
        return 0

    if custom_points is not None:
        pts = custom_points
    else:
        rule = rules_map.get(rule_key)
        if not rule or not rule.is_active or rule.points <= 0:
            return 0
        pts = rule.points

    if pts <= 0:
        return 0

    tx = PointTransaction(
        user_id=user_id,
        rule_key=rule_key,
        points=pts,
        reason=reason,
        reference_key=reference_key,
        created_at=created_at or datetime.utcnow(),
    )
    db.add(tx)
    existing_refs.add(reference_key)
    return pts


def _notify_badge(db: Session, user_id: int, badge_name: str, reward_pts: int):
    notif = Notification(
        user_id=user_id,
        title=f"Chúc mừng! Bạn vừa mở khóa danh hiệu '{badge_name}'",
        message=f"Bạn đã nhận được danh hiệu '{badge_name}' kèm +{reward_pts} điểm thưởng (XP). Tiếp tục phát huy nhé!",
        type="success",
        is_read=False,
    )
    db.add(notif)


def sync_user_gamification(db: Session, user_id: int):
    """
    Đồng bộ điểm thưởng và danh hiệu cho 1 học viên từ toàn bộ lịch sử học tập thực tế:
    - Hoàn thành tài liệu / Flashcard / Quiz đạt / Quiz >= 80đ
    - Ghi nhận tiến bộ rõ rệt (+15đ ở chủ đề yếu - Mục 19)
    - Duy trì chuỗi ngày học (3, 7, 14 ngày)
    - Mở khóa danh hiệu & thưởng điểm danh hiệu
    """
    rules = db.query(PointRule).all()
    rules_map = {r.rule_key: r for r in rules}

    existing_refs = {
        row[0]
        for row in db.query(PointTransaction.reference_key)
        .filter(PointTransaction.user_id == user_id)
        .all()
    }

    sessions = (
        db.query(LearningSession)
        .options(joinedload(LearningSession.item))
        .filter(LearningSession.user_id == user_id, LearningSession.status == "completed")
        .all()
    )
    quiz_results = (
        db.query(QuizResult)
        .options(joinedload(QuizResult.quiz).joinedload(Quiz.item))
        .filter(QuizResult.user_id == user_id)
        .order_by(QuizResult.taken_at.asc())
        .all()
    )
    topic_name_map = {t.id: t.name for t in db.query(Topic.id, Topic.name).all()}
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()

    # 1. Cộng điểm hoàn thành bài học & Flashcard
    points_added = 0
    for s in sessions:
        if not s.item:
            continue
        if s.item.content_type == "flashcard_set":
            points_added += _award_points_once(
                db,
                existing_refs,
                rules_map,
                user_id,
                rule_key="flashcard_completed",
                reason=f"Hoàn thành bộ thẻ ghi nhớ: {s.item.title}",
                reference_key=f"flashcard:{s.item_id}",
                created_at=s.ended_at or s.started_at,
            )
        elif s.item.content_type != "quiz":
            points_added += _award_points_once(
                db,
                existing_refs,
                rules_map,
                user_id,
                rule_key="lesson_completed",
                reason=f"Hoàn thành bài học: {s.item.title}",
                reference_key=f"lesson:{s.item_id}",
                created_at=s.ended_at or s.started_at,
            )

    # 2. Cộng điểm Quiz (vượt qua, xuất sắc >= 80đ, tiến bộ rõ rệt +15đ và củng cố mục tiêu nhỏ)
    quiz_by_topic = defaultdict(list)
    failed_quiz_time_by_topic = {}
    high_quiz_ids = set()
    for qr in quiz_results:
        if not qr.quiz or not qr.quiz.item:
            continue
        title = qr.quiz.title or qr.quiz.item.title
        tid = qr.quiz.item.topic_id
        quiz_by_topic[tid].append((qr.score, qr.taken_at, topic_name_map.get(tid, f"Chủ đề {tid}")))

        if (not qr.is_passed or qr.score < 60) and qr.taken_at:
            prev_t = failed_quiz_time_by_topic.get(tid)
            if prev_t is None or qr.taken_at > prev_t:
                failed_quiz_time_by_topic[tid] = qr.taken_at

        if qr.is_passed:
            points_added += _award_points_once(
                db,
                existing_refs,
                rules_map,
                user_id,
                rule_key="quiz_passed",
                reason=f"Vượt qua bài kiểm tra: {title} ({round(qr.score, 1)}đ)",
                reference_key=f"quiz_pass:{qr.quiz_id}",
                created_at=qr.taken_at,
            )
        if qr.score >= 80:
            high_quiz_ids.add(qr.quiz_id)
            points_added += _award_points_once(
                db,
                existing_refs,
                rules_map,
                user_id,
                rule_key="quiz_high_score",
                reason=f"Đạt điểm xuất sắc ({round(qr.score, 1)}đ) ở bài kiểm tra: {title}",
                reference_key=f"quiz_high:{qr.quiz_id}",
                created_at=qr.taken_at,
            )

    # 2.5. Mục tiêu nhỏ vừa sức (micro_goal_completed):
    # Cộng thưởng khi học viên hoàn thành 1 bài học / Flashcard củng cố thuộc chủ đề từng làm Quiz chưa đạt (sau thời điểm chưa đạt)
    for s in sessions:
        if not s.item or s.item.content_type == "quiz":
            continue
        tid = s.item.topic_id
        fail_ts = failed_quiz_time_by_topic.get(tid)
        done_ts = s.ended_at or s.started_at
        if fail_ts and done_ts and done_ts > fail_ts:
            tname = topic_name_map.get(tid, f"Chủ đề {tid}")
            points_added += _award_points_once(
                db,
                existing_refs,
                rules_map,
                user_id,
                rule_key="micro_goal_completed",
                reason=f"Hoàn thành mục tiêu củng cố chủ đề '{tname}': {s.item.title}",
                reference_key=f"micro_remedial:{tid}",
                created_at=done_ts,
            )

    # Mục 19: Ghi nhận người học tiến bộ (cải thiện >= 15đ ở lần thi sau)
    improved_topics = []
    for tid, attempts in quiz_by_topic.items():
        if len(attempts) >= 2:
            first_score = attempts[0][0]
            best_later = max(a[0] for a in attempts[1:])
            latest_score = attempts[-1][0]
            delta_best = round(best_later - first_score, 1)
            if delta_best >= 15.0:
                tname = attempts[-1][2]
                points_added += _award_points_once(
                    db,
                    existing_refs,
                    rules_map,
                    user_id,
                    rule_key="quiz_improvement",
                    reason=f"Tiến bộ vượt bậc (+{delta_best}đ) ở chủ đề '{tname}'",
                    reference_key=f"quiz_improve:topic_{tid}",
                    created_at=attempts[-1][1],
                )
                # Chỉ hiển thị thẻ nổi bật tiến bộ khi kết quả gần nhất đã đạt (>= 60đ) và cao hơn lần đầu
                if latest_score >= 60 and latest_score > first_score:
                    improved_topics.append(
                        {
                            "topic_name": tname,
                            "first_score": round(first_score, 1),
                            "latest_score": round(latest_score, 1),
                            "improvement_delta": round(latest_score - first_score, 1),
                        }
                    )

    # 3. Cộng điểm chuỗi ngày học liên tiếp
    streak = profile.learning_streak if profile else 0
    for milestone in (3, 7, 14):
        if streak >= milestone:
            points_added += _award_points_once(
                db,
                existing_refs,
                rules_map,
                user_id,
                rule_key="streak_bonus",
                reason=f"Duy trì chuỗi học tập {milestone} ngày liên tiếp",
                reference_key=f"streak:{milestone}",
            )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()

    # 4. Kiểm tra và mở khóa danh hiệu (Mục 17)
    total_points = (
        db.query(func.coalesce(func.sum(PointTransaction.points), 0))
        .filter(PointTransaction.user_id == user_id)
        .scalar()
        or 0
    )
    completed_count = len(sessions)
    micro_goals_done = sum(1 for s in sessions if s.item and s.item.difficulty == "beginner")

    metrics = {
        "completed_items": completed_count,
        "high_quiz_count": len(high_quiz_ids),
        "improved_topics": len(improved_topics),
        "streak_days": streak,
        "micro_goals_done": micro_goals_done,
        "total_points": int(total_points),
    }

    active_badges = db.query(Badge).filter(Badge.is_active == True).all()
    earned_badge_ids = {
        row[0]
        for row in db.query(UserBadge.badge_id).filter(UserBadge.user_id == user_id).all()
    }

    newly_awarded = False
    for b in active_badges:
        if b.id in earned_badge_ids:
            continue
        current_val = metrics.get(b.criteria_type, 0)
        if current_val >= b.criteria_value:
            ub = UserBadge(user_id=user_id, badge_id=b.id)
            db.add(ub)
            earned_badge_ids.add(b.id)
            if b.points_reward > 0:
                _award_points_once(
                    db,
                    existing_refs,
                    rules_map,
                    user_id,
                    rule_key="badge_reward",
                    reason=f"Nhận danh hiệu '{b.name}'",
                    reference_key=f"badge:{b.code}",
                    custom_points=b.points_reward,
                )
            _notify_badge(db, user_id, b.name, b.points_reward)
            newly_awarded = True

    if newly_awarded:
        try:
            db.commit()
        except IntegrityError:
            db.rollback()

    # Làm mới cache Redis của bảng xếp hạng ngay khi có thay đổi điểm hoặc danh hiệu
    if points_added > 0 or newly_awarded:
        cache_delete_prefix("lb:top:")

    return improved_topics


def _build_micro_goals(db: Session, user_id: int, profile: LearningProfile = None) -> list:
    """
    Mục 20 – Khuyến khích người học yếu / người mới:
    Tạo ra tối đa 3 mục tiêu nhỏ vừa sức LUÔN trỏ tới học liệu CHƯA HOÀN THÀNH (hoặc Quiz cần thi lại),
    hiển thị đúng điểm thưởng thực tế và tự cập nhật/biến mất ngay sau khi người học hoàn thành.
    """
    masteries = get_topic_mastery_breakdown(db, user_id, profile)
    mastery_by_tid = {m["topic_id"]: m for m in masteries}
    weak_topics = [m for m in masteries if m["status"] == "weak"]
    in_prog_topics = [m for m in masteries if m["status"] in ("in_progress", "not_started")]

    completed_sessions = {
        s.item_id
        for s in db.query(LearningSession)
        .filter(LearningSession.user_id == user_id, LearningSession.status == "completed")
        .all()
    }
    passed_quiz_items = {
        row[0]
        for row in db.query(Quiz.item_id)
        .join(QuizResult, QuizResult.quiz_id == Quiz.id)
        .filter(QuizResult.user_id == user_id, QuizResult.is_passed == True)
        .all()
    }
    completed_all = completed_sessions.union(passed_quiz_items)

    earned_refs = {
        row[0]
        for row in db.query(PointTransaction.reference_key)
        .filter(PointTransaction.user_id == user_id)
        .all()
    }

    rules_map = {r.rule_key: r.points for r in db.query(PointRule).filter(PointRule.is_active == True).all()}
    lesson_pts = rules_map.get("lesson_completed", 25)
    fc_pts = rules_map.get("flashcard_completed", 20)
    micro_pts = rules_map.get("micro_goal_completed", 35)
    quiz_pass_pts = rules_map.get("quiz_passed", 40)

    goals = []

    # Mục tiêu 1: Củng cố chủ đề yếu — CHỈ gợi ý học liệu CHƯA HOÀN THÀNH (hoặc Quiz thi lại nếu đã học hết tài liệu)
    for wt in weak_topics:
        tid = wt["topic_id"]
        remedial_ref = f"micro_remedial:{tid}"
        uncompleted_remedial = (
            db.query(LearningItem)
            .filter(
                LearningItem.topic_id == tid,
                LearningItem.is_active == True,
                LearningItem.content_type.in_(["document", "flashcard_set"]),
                ~LearningItem.id.in_(completed_all) if completed_all else True,
            )
            .order_by(LearningItem.id.asc())
            .first()
        )

        if uncompleted_remedial and remedial_ref not in earned_refs:
            is_fc = uncompleted_remedial.content_type == "flashcard_set"
            base_pts = fc_pts if is_fc else lesson_pts
            target_route = f"/flashcard/{uncompleted_remedial.id}" if is_fc else f"/learning/{uncompleted_remedial.id}"
            goals.append(
                {
                    "id": f"remedial_{tid}_{uncompleted_remedial.id}",
                    "title": f"Ôn nhẹ: {uncompleted_remedial.title}",
                    "description": f"Hoàn thành bài củng cố chủ đề '{wt['topic_name']}' (~{uncompleted_remedial.estimated_minutes or 15} phút) để nhận +{base_pts} XP bài học và +{micro_pts} XP thưởng củng cố.",
                    "target_route": target_route,
                    "reward_points": base_pts + micro_pts,
                    "progress_percent": min(100, wt["mastery_percent"]),
                    "completed": False,
                    "tag": "Củng cố vừa sức",
                }
            )
            break

        # Nếu đã hoàn thành mục tiêu ôn lý thuyết của chủ đề yếu -> đề xuất thi lại Quiz để thoát trạng thái yếu
        topic_quiz = (
            db.query(LearningItem)
            .filter(
                LearningItem.topic_id == tid,
                LearningItem.is_active == True,
                LearningItem.content_type == "quiz",
            )
            .first()
        )
        if topic_quiz:
            quiz_obj = db.query(Quiz).filter(Quiz.item_id == topic_quiz.id).first()
            already_passed_once = quiz_obj and f"quiz_pass:{quiz_obj.id}" in earned_refs
            reward_xp = rules_map.get("quiz_improvement", 60) if already_passed_once else quiz_pass_pts
            goals.append(
                {
                    "id": f"retake_quiz_{tid}_{topic_quiz.id}",
                    "title": f"Thi lại cải thiện: {topic_quiz.title}",
                    "description": f"Bạn đã ôn tập chủ đề '{wt['topic_name']}'. Đạt ≥ 60đ để thoát trạng thái cần ôn tập và cập nhật hồ sơ năng lực!",
                    "target_route": f"/quiz/{topic_quiz.id}",
                    "reward_points": reward_xp,
                    "progress_percent": min(100, wt["mastery_percent"]),
                    "completed": False,
                    "tag": "Vượt chủ đề yếu",
                }
            )
            break

    # Mục tiêu 2: Hoàn thành 1 bộ Flashcard chưa học (ưu tiên chủ đề đã mở khóa tiên quyết)
    all_fcs = (
        db.query(LearningItem)
        .filter(
            LearningItem.is_active == True,
            LearningItem.content_type == "flashcard_set",
        )
        .order_by(LearningItem.id.asc())
        .all()
    )
    unlearned_fcs = [f for f in all_fcs if f.id not in completed_all]
    unlearned_fc = next(
        (f for f in unlearned_fcs if mastery_by_tid.get(f.topic_id, {}).get("prerequisites_met", True)),
        unlearned_fcs[0] if unlearned_fcs else None,
    )
    if unlearned_fc:
        est_mins = unlearned_fc.estimated_minutes or 15
        goals.append(
            {
                "id": f"micro_fc_{unlearned_fc.id}",
                "title": f"Luyện nhanh: {unlearned_fc.title}",
                "description": f"Chỉ mất khoảng {est_mins} phút để ghi nhớ các khái niệm cốt lõi và nhận ngay +{fc_pts} XP.",
                "target_route": f"/flashcard/{unlearned_fc.id}",
                "reward_points": fc_pts,
                "progress_percent": 0,
                "completed": False,
                "tag": f"Ôn nhanh {est_mins} phút",
            }
        )

    # Mục tiêu 3: Trỏ trực tiếp tới 1 bài học CHƯA HOÀN THÀNH trong chủ đề đang học (đã đủ tiên quyết)
    if len(goals) < 3:
        for tp in in_prog_topics:
            if not tp.get("prerequisites_met", True):
                continue
            next_doc = (
                db.query(LearningItem)
                .filter(
                    LearningItem.topic_id == tp["topic_id"],
                    LearningItem.is_active == True,
                    LearningItem.content_type == "document",
                    ~LearningItem.id.in_(completed_all) if completed_all else True,
                )
                .order_by(LearningItem.id.asc())
                .first()
            )
            if next_doc and not any(g["target_route"] == f"/learning/{next_doc.id}" for g in goals):
                goals.append(
                    {
                        "id": f"step_item_{next_doc.id}",
                        "title": f"Học tiếp: {next_doc.title}",
                        "description": f"Thuộc '{tp['topic_name']}' ({tp['completed_items']}/{tp['total_items']} học liệu đã xong). Hoàn thành để nhận +{lesson_pts} XP.",
                        "target_route": f"/learning/{next_doc.id}",
                        "reward_points": lesson_pts,
                        "progress_percent": tp["mastery_percent"],
                        "completed": False,
                        "tag": "Từng bước tiến bộ",
                    }
                )
                break

    return goals[:3]


def get_gamification_overview(db: Session, user_id: int):
    """Lấy toàn bộ thông tin Gamification cho sinh viên (Mục 16-21)."""
    improvements = sync_user_gamification(db, user_id)
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()

    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    total_points = int(
        db.query(func.coalesce(func.sum(PointTransaction.points), 0))
        .filter(PointTransaction.user_id == user_id)
        .scalar()
        or 0
    )
    weekly_points = int(
        db.query(func.coalesce(func.sum(PointTransaction.points), 0))
        .filter(PointTransaction.user_id == user_id, PointTransaction.created_at >= week_ago)
        .scalar()
        or 0
    )
    monthly_points = int(
        db.query(func.coalesce(func.sum(PointTransaction.points), 0))
        .filter(PointTransaction.user_id == user_id, PointTransaction.created_at >= month_ago)
        .scalar()
        or 0
    )

    # Tính thứ hạng toàn khóa của sinh viên
    lb = get_leaderboard(db, user_id, period="all_time")
    rank_all = lb["current_user_entry"]["rank"] if lb["current_user_entry"] else 1
    total_students = (
        db.query(func.count(User.id))
        .filter(User.role == "student", User.is_active == True)
        .scalar()
        or 1
    )

    # Danh hiệu
    all_badges = db.query(Badge).filter(Badge.is_active == True).order_by(Badge.id.asc()).all()
    earned_map = {
        ub.badge_id: ub.awarded_at
        for ub in db.query(UserBadge).filter(UserBadge.user_id == user_id).all()
    }
    badges_out = []
    for b in all_badges:
        earned = b.id in earned_map
        badges_out.append(
            {
                "id": b.id,
                "code": b.code,
                "name": b.name,
                "description": b.description,
                "category": b.category,
                "icon": b.icon,
                "color": b.color,
                "criteria_type": b.criteria_type,
                "criteria_value": b.criteria_value,
                "points_reward": b.points_reward,
                "is_active": b.is_active,
                "earned": earned,
                "awarded_at": earned_map.get(b.id),
            }
        )

    rules = db.query(PointRule).filter(PointRule.is_active == True).order_by(PointRule.id.asc()).all()
    micro_goals = _build_micro_goals(db, user_id, profile)

    return {
        "total_points": total_points,
        "weekly_points": weekly_points,
        "monthly_points": monthly_points,
        "rank_all_time": rank_all,
        "total_students": int(total_students),
        "level": compute_level_info(total_points),
        "earned_badges_count": len(earned_map),
        "total_badges_count": len(all_badges),
        "badges": badges_out,
        "improvements": improvements,
        "micro_goals": micro_goals,
        "point_rules": rules,
    }


def get_leaderboard(db: Session, current_user_id: int, period: str = "all_time", limit: int = 20):
    """
    Mục 22 & Scaling 10k+ users:
    - Truy vấn 100% ở cấp SQL (GROUP BY + ORDER BY + LIMIT), KHÔNG nạp toàn bộ học viên lên RAM Python.
    - Kết hợp Redis Cache (TTL 60 giây) cho danh sách Top N để chịu tải đọc cao.
    """
    now = datetime.utcnow()
    cutoff = None
    if period == "weekly":
        cutoff = now - timedelta(days=7)
    elif period == "monthly":
        cutoff = now - timedelta(days=30)

    cache_key = f"lb:top:{period}:{limit}"
    cached_top = cache_get_json(cache_key)

    if cached_top is None:
        cutoff_clause = "AND pt.created_at >= :cutoff" if cutoff else ""
        top_sql = text(
            f"""
            SELECT
                u.id AS user_id,
                u.full_name,
                u.avatar_url,
                COALESCE(p_period.pts, 0) AS period_points,
                COALESCE(p_all.pts, 0) AS total_points,
                COALESCE(b.cnt, 0) AS badges_count,
                CASE WHEN imp.user_id IS NOT NULL THEN 1 ELSE 0 END AS is_most_improved
            FROM users u
            LEFT JOIN (
                SELECT user_id, SUM(points) AS pts
                FROM point_transactions pt
                WHERE 1=1 {cutoff_clause}
                GROUP BY user_id
            ) p_period ON p_period.user_id = u.id
            LEFT JOIN (
                SELECT user_id, SUM(points) AS pts
                FROM point_transactions
                GROUP BY user_id
            ) p_all ON p_all.user_id = u.id
            LEFT JOIN (
                SELECT user_id, COUNT(*) AS cnt
                FROM user_badges
                GROUP BY user_id
            ) b ON b.user_id = u.id
            LEFT JOIN (
                SELECT DISTINCT user_id
                FROM point_transactions
                WHERE rule_key = 'quiz_improvement'
            ) imp ON imp.user_id = u.id
            LEFT JOIN learning_profiles lp ON lp.user_id = u.id
            WHERE u.role = 'student' AND u.is_active = 1
            ORDER BY period_points DESC, badges_count DESC, COALESCE(lp.total_items_completed, 0) DESC, COALESCE(lp.avg_quiz_score, 0) DESC, u.id ASC
            LIMIT :lim
            """
        )
        params = {"lim": limit}
        if cutoff:
            params["cutoff"] = cutoff

        rows = db.execute(top_sql, params).mappings().all()
        cached_top = []
        for idx, r in enumerate(rows, start=1):
            lvl = compute_level_info(int(r["total_points"]))
            cached_top.append(
                {
                    "rank": idx,
                    "user_id": int(r["user_id"]),
                    "full_name": r["full_name"],
                    "avatar_url": r["avatar_url"],
                    "points": int(r["period_points"]),
                    "level": lvl["level"],
                    "level_title": lvl["title"],
                    "badges_count": int(r["badges_count"]),
                    "is_most_improved": bool(r["is_most_improved"]),
                }
            )
        cache_set_json(cache_key, cached_top, ttl_seconds=60)

    entries = [{**item, "is_current_user": item["user_id"] == current_user_id} for item in cached_top]
    current_user_entry = next((e for e in entries if e["is_current_user"]), None)

    # Nếu học viên hiện tại không nằm trong Top N -> tính thứ hạng bằng 1 câu SQL nhẹ
    if current_user_entry is None:
        u = db.query(User).filter(User.id == current_user_id).first()
        if u and u.role == "student":
            my_period_q = db.query(func.coalesce(func.sum(PointTransaction.points), 0)).filter(
                PointTransaction.user_id == current_user_id
            )
            if cutoff:
                my_period_q = my_period_q.filter(PointTransaction.created_at >= cutoff)
            my_pts = int(my_period_q.scalar() or 0)
            my_total = int(
                db.query(func.coalesce(func.sum(PointTransaction.points), 0))
                .filter(PointTransaction.user_id == current_user_id)
                .scalar()
                or 0
            )
            my_badges = int(
                db.query(func.count(UserBadge.id))
                .filter(UserBadge.user_id == current_user_id)
                .scalar()
                or 0
            )
            cutoff_clause = "AND pt.created_at >= :cutoff" if cutoff else ""
            rank_sql = text(
                f"""
                SELECT COUNT(*) + 1 AS my_rank
                FROM users u
                LEFT JOIN (
                    SELECT user_id, SUM(points) AS pts
                    FROM point_transactions pt
                    WHERE 1=1 {cutoff_clause}
                    GROUP BY user_id
                ) p ON p.user_id = u.id
                WHERE u.role = 'student' AND u.is_active = 1
                  AND COALESCE(p.pts, 0) > :my_pts
                """
            )
            r_params = {"my_pts": my_pts}
            if cutoff:
                r_params["cutoff"] = cutoff
            my_rank = int(db.execute(rank_sql, r_params).scalar() or 1)
            lvl = compute_level_info(my_total)
            current_user_entry = {
                "rank": my_rank,
                "user_id": u.id,
                "full_name": u.full_name,
                "avatar_url": u.avatar_url,
                "points": my_pts,
                "level": lvl["level"],
                "level_title": lvl["title"],
                "badges_count": my_badges,
                "is_most_improved": False,
                "is_current_user": True,
            }

    return {
        "period": period,
        "entries": entries,
        "current_user_entry": current_user_entry,
    }
