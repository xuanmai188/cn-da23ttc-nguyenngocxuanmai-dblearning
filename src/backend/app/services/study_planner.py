"""Dịch vụ tính toán thời lượng khóa học, kế hoạch học cá nhân và cảnh báo tiến độ (Nhóm 2 - Mục 9-15, 39)."""
import math
from collections import defaultdict
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

from app.models.models import (
    Topic,
    LearningItem,
    LearningSession,
    QuizResult,
    StudyPlan,
    Notification,
)

VN_OFFSET = timedelta(hours=7)


def _now_vn() -> datetime:
    return datetime.utcnow() + VN_OFFSET


def _upsert_pace_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notif_type: str = "info",
    remind_after_days: int = 7,
    bump_unread_on_remind: bool = True,
):
    """
    Cập nhật hoặc tạo mới thông báo tiến độ học tập theo từng loại trạng thái:
    - Tránh spam tạo hàng loạt thông báo trùng lặp mỗi 24 giờ khi học viên không đổi trạng thái.
    - Luôn cập nhật nội dung mới nhất (thực tế % vs dự kiến %) trên bản ghi hiện có để không lệch số.
    """
    now = datetime.utcnow()
    existing = (
        db.query(Notification)
        .filter(
            Notification.user_id == user_id,
            Notification.title == title,
        )
        .order_by(Notification.created_at.desc())
        .first()
    )
    if not existing:
        notif = Notification(
            user_id=user_id,
            title=title,
            message=message,
            type=notif_type,
            is_read=False,
        )
        db.add(notif)
        db.commit()
        return

    changed = False
    if existing.message != message:
        existing.message = message
        changed = True
    if existing.type != notif_type:
        existing.type = notif_type
        changed = True

    # Chỉ nhắc lại (đánh dấu chưa đọc + làm mới thời gian) cho cảnh báo sau chu kỳ dài
    if (
        bump_unread_on_remind
        and existing.is_read
        and existing.created_at
        and (now - existing.created_at) >= timedelta(days=remind_after_days)
    ):
        existing.is_read = False
        existing.created_at = now
        changed = True

    if changed:
        db.commit()


def _ensure_student_notification(db: Session, user_id: int, title: str, message: str, notif_type: str = "info"):
    """Tạo thông báo cho sinh viên (chống trùng lặp cùng tiêu đề trong vòng 24 giờ)."""
    cutoff = datetime.utcnow() - timedelta(hours=24)
    exists = (
        db.query(Notification)
        .filter(
            Notification.user_id == user_id,
            Notification.title == title,
            Notification.created_at >= cutoff,
        )
        .first()
    )
    if not exists:
        notif = Notification(
            user_id=user_id,
            title=title,
            message=message,
            type=notif_type,
            is_read=False,
        )
        db.add(notif)
        db.commit()


def _get_or_create_study_plan(db: Session, user_id: int, total_course_minutes: int) -> StudyPlan:
    plan = db.query(StudyPlan).filter(StudyPlan.user_id == user_id).first()
    if not plan:
        hours_per_week = 4.0
        weeks_needed = max(1, math.ceil((total_course_minutes / 60.0) / hours_per_week))
        now = datetime.utcnow()
        plan = StudyPlan(
            user_id=user_id,
            hours_per_week=hours_per_week,
            study_days_per_week=4,
            plan_mode="weekly",
            start_date=now,
            target_end_date=now + timedelta(weeks=weeks_needed),
        )
        db.add(plan)
        db.commit()
        db.refresh(plan)
    elif not plan.target_end_date:
        weeks_needed = max(1, math.ceil((total_course_minutes / 60.0) / max(plan.hours_per_week, 0.5)))
        base_start = plan.start_date or datetime.utcnow()
        plan.target_end_date = base_start + timedelta(weeks=weeks_needed)
        db.commit()
        db.refresh(plan)
    return plan


def build_study_plan_overview(db: Session, user_id: int, trigger_notifications: bool = True):
    """
    Tính toán đầy đủ:
    - Thời lượng toàn khóa học (Mục 9)
    - Thời lượng từng chủ đề (Mục 10)
    - So sánh tiến độ thực tế vs dự kiến, học sớm / học chậm / nguy cơ trễ (Mục 12-15)
    - Phân bổ lịch học cá nhân theo ngày / tuần / tháng (Mục 11)
    - Tự động đẩy thông báo cảnh báo / khen thưởng vào trung tâm thông báo sinh viên (Mục 39)
    """
    topics = db.query(Topic).filter(Topic.is_active == True).order_by(Topic.order_index, Topic.id).all()
    items = db.query(LearningItem).filter(LearningItem.is_active == True).all()
    sessions = db.query(LearningSession).filter(LearningSession.user_id == user_id).all()
    quiz_results = db.query(QuizResult).filter(QuizResult.user_id == user_id).all()

    topic_map = {t.id: t for t in topics}
    topic_order = {t.id: (t.order_index if t.order_index is not None else t.id) for t in topics}

    session_by_item = {}
    last_activity_at = None
    for s in sessions:
        if s.item_id not in session_by_item or s.id > session_by_item[s.item_id].id:
            session_by_item[s.item_id] = s
        ts = s.ended_at or s.started_at
        if ts and (last_activity_at is None or ts > last_activity_at):
            last_activity_at = ts

    passed_quiz_items = set()
    for qr in quiz_results:
        if qr.taken_at and (last_activity_at is None or qr.taken_at > last_activity_at):
            last_activity_at = qr.taken_at
        if qr.quiz and qr.is_passed:
            passed_quiz_items.add(qr.quiz.item_id)

    # Sắp xếp học liệu theo thứ tự sư phạm chuẩn
    diff_rank = {"beginner": 1, "intermediate": 2, "advanced": 3}
    type_rank = {"document": 1, "video": 2, "flashcard_set": 3, "quiz": 4}
    ordered_items = sorted(
        items,
        key=lambda it: (
            topic_order.get(it.topic_id, 999),
            diff_rank.get(it.difficulty, 2),
            type_rank.get(it.content_type, 2),
            it.id,
        ),
    )

    # Mục 9 & 10: Tính thời lượng toàn khóa và từng chủ đề
    items_by_topic = defaultdict(list)
    total_items = len(ordered_items)
    completed_items = 0
    total_course_minutes = 0
    completed_minutes = 0
    remaining_items = []
    advanced_suggestions = []

    for it in ordered_items:
        mins = it.estimated_minutes or 15
        total_course_minutes += mins
        items_by_topic[it.topic_id].append(it)

        sess = session_by_item.get(it.id)
        is_completed = (sess and sess.status == "completed") or (it.id in passed_quiz_items)
        is_in_progress = (not is_completed) and (sess is not None and sess.status == "in_progress")

        if is_completed:
            completed_items += 1
            completed_minutes += mins
        else:
            t_name = topic_map[it.topic_id].name if it.topic_id in topic_map else f"Chủ đề {it.topic_id}"
            sched_item = {
                "item_id": it.id,
                "title": it.title,
                "topic_name": t_name,
                "content_type": it.content_type,
                "difficulty": it.difficulty,
                "estimated_minutes": mins,
                "status": "in_progress" if is_in_progress else "next",
            }
            remaining_items.append(sched_item)
            if it.difficulty in ("advanced", "intermediate") and len(advanced_suggestions) < 4:
                advanced_suggestions.append(sched_item)

    topic_durations = []
    for t in topics:
        t_items = items_by_topic.get(t.id, [])
        t_total_mins = sum((it.estimated_minutes or 15) for it in t_items)
        t_comp_items = 0
        t_comp_mins = 0
        doc_cnt = 0
        fc_cnt = 0
        quiz_cnt = 0

        for it in t_items:
            if it.content_type == "quiz":
                quiz_cnt += 1
            elif it.content_type == "flashcard_set":
                fc_cnt += 1
            else:
                doc_cnt += 1

            sess = session_by_item.get(it.id)
            if (sess and sess.status == "completed") or (it.id in passed_quiz_items):
                t_comp_items += 1
                t_comp_mins += it.estimated_minutes or 15

        # Đồng bộ công thức % tiến độ theo số học liệu hoàn thành (khớp 100% với Lộ trình & Chủ đề)
        t_pct = round((t_comp_items / len(t_items)) * 100.0, 1) if t_items else 0.0
        topic_durations.append(
            {
                "topic_id": t.id,
                "topic_name": t.name,
                "slug": t.slug,
                "order_index": t.order_index or 0,
                "total_items": len(t_items),
                "completed_items": t_comp_items,
                "document_count": doc_cnt,
                "flashcard_count": fc_cnt,
                "quiz_count": quiz_cnt,
                "estimated_minutes": t_total_mins,
                "completed_minutes": t_comp_mins,
                "remaining_minutes": max(0, t_total_mins - t_comp_mins),
                "progress_percent": t_pct,
            }
        )

    plan = _get_or_create_study_plan(db, user_id, max(total_course_minutes, 60))
    now_utc = datetime.utcnow()
    start_dt = plan.start_date or now_utc
    target_dt = plan.target_end_date or (start_dt + timedelta(weeks=4))
    if target_dt <= start_dt:
        target_dt = start_dt + timedelta(days=7)

    remaining_minutes = max(0, total_course_minutes - completed_minutes)
    remaining_hours = round(remaining_minutes / 60.0, 1)
    estimated_weeks_to_finish = round(remaining_hours / max(plan.hours_per_week, 0.5), 1)

    # Mục 12: So sánh tiến độ thực tế vs dự kiến
    # Đồng bộ tiến độ thực tế (%) = (số học liệu đã hoàn thành / tổng số học liệu) * 100
    # để khớp hoàn toàn với Lộ trình học tập (/my-path) và Chủ đề học tập (/topics).
    actual_pct = round((completed_items / total_items) * 100.0, 1) if total_items > 0 else 0.0
    total_span_secs = max((target_dt - start_dt).total_seconds(), 86400.0)
    elapsed_secs = max(0.0, (now_utc - start_dt).total_seconds())
    expected_pct = round(min(100.0, (elapsed_secs / total_span_secs) * 100.0), 1)
    delta_pct = round(actual_pct - expected_pct, 1)

    is_past_deadline = now_utc > target_dt
    remaining_days = max(0, (target_dt - now_utc).days)
    remaining_weeks = max(remaining_days / 7.0, 0.25)
    required_hours_per_week = round(remaining_hours / remaining_weeks, 1) if remaining_hours > 0 else 0.0

    days_since_last = (now_utc - last_activity_at).days if last_activity_at else None
    effective_inactivity_days = days_since_last
    if plan.last_adjusted_at:
        days_since_adjust = max(0, (now_utc - plan.last_adjusted_at).days)
        if effective_inactivity_days is not None:
            effective_inactivity_days = min(effective_inactivity_days, days_since_adjust)

    # Mục 13, 14, 15: Phân loại trạng thái & hành động
    if actual_pct >= 100.0 or remaining_minutes == 0:
        pace_status = "completed"
        pace_label = "Đã hoàn thành khóa học"
        action_type = "none"
        pace_msg = (
            f"Chúc mừng! Bạn đã hoàn thành toàn bộ {total_items}/{total_items} học liệu "
            "trong kế hoạch môn Cơ sở dữ liệu."
        )
    elif delta_pct >= 10.0:
        pace_status = "ahead"
        pace_label = "Vượt tiến độ dự kiến"
        action_type = "accelerate"
        pace_msg = (
            f"Tuyệt vời! Tiến độ thực tế đạt {actual_pct}% ({completed_items}/{total_items} học liệu), "
            f"cao hơn tiến độ dự kiến {expected_pct}% là +{delta_pct} điểm %. "
            "Bạn có thể thử thách sớm các nội dung nâng cao bên dưới hoặc rút ngắn ngày hoàn thành mục tiêu."
        )
        if trigger_notifications:
            _upsert_pace_notification(
                db,
                user_id,
                title="Chúc mừng: Bạn đang vượt tiến độ học tập!",
                message=(
                    f"Tiến độ thực tế đạt {actual_pct}% ({completed_items}/{total_items} học liệu) "
                    f"so với kế hoạch dự kiến {expected_pct}% (nhanh hơn +{delta_pct} điểm %). "
                    "Hãy khám phá thêm bài học nâng cao nhé!"
                ),
                notif_type="success",
                bump_unread_on_remind=False,
            )
    elif (
        delta_pct <= -25.0
        or (effective_inactivity_days is not None and effective_inactivity_days >= 4 and delta_pct < 0 and remaining_minutes > 0)
        or (effective_inactivity_days is not None and effective_inactivity_days >= 14 and remaining_minutes > 0)
        or (is_past_deadline and remaining_minutes > 0)
    ):
        pace_status = "at_risk"
        pace_label = "Nguy cơ trễ tiến độ"
        action_type = "alert"
        if days_since_last is not None and days_since_last >= 4 and delta_pct < 0:
            pace_msg = (
                f"Bạn đã gián đoạn học {days_since_last} ngày; tiến độ thực tế đạt {actual_pct}% "
                f"({completed_items}/{total_items} học liệu) so với dự kiến {expected_pct}% "
                f"(chậm {abs(delta_pct)} điểm %). Hãy bấm 'Phân bổ lại kế hoạch' để điều chỉnh lộ trình vừa sức."
            )
        elif days_since_last is not None and days_since_last >= 14:
            pace_msg = (
                f"Bạn đã gián đoạn học {days_since_last} ngày (tiến độ hiện tại {actual_pct}% "
                f"so với dự kiến {expected_pct}%). Hãy quay lại nhịp học hoặc bấm 'Phân bổ lại kế hoạch' để giữ vững mục tiêu."
            )
        else:
            pace_msg = (
                f"Tiến độ thực tế đạt {actual_pct}% ({completed_items}/{total_items} học liệu), "
                f"chậm {abs(delta_pct)} điểm % so với dự kiến {expected_pct}%. "
                f"Để kịp mục tiêu cần khoảng {required_hours_per_week} giờ/tuần, hoặc bạn có thể tự động phân bổ lại kế hoạch."
            )
        if trigger_notifications:
            _upsert_pace_notification(
                db,
                user_id,
                title="Cảnh báo nguy cơ trễ tiến độ học tập",
                message=pace_msg,
                notif_type="warning",
                remind_after_days=7,
                bump_unread_on_remind=True,
            )
    elif delta_pct <= -10.0:
        pace_status = "behind"
        pace_label = "Chậm hơn kế hoạch"
        action_type = "rebalance"
        pace_msg = (
            f"Tiến độ thực tế đạt {actual_pct}% ({completed_items}/{total_items} học liệu), "
            f"chậm {abs(delta_pct)} điểm % so với dự kiến {expected_pct}%. "
            "Hãy dành thêm một chút thời gian trong tuần này hoặc bấm 'Phân bổ lại kế hoạch' để cập nhật lịch học."
        )
        if trigger_notifications:
            _upsert_pace_notification(
                db,
                user_id,
                title="Nhắc nhở tiến độ học tập",
                message=(
                    f"Tiến độ thực tế đạt {actual_pct}% ({completed_items}/{total_items} học liệu), "
                    f"chậm {abs(delta_pct)} điểm % so với kế hoạch dự kiến {expected_pct}%. "
                    "Vào mục Kế hoạch học tập để xem bài cần học hôm nay."
                ),
                notif_type="info",
                remind_after_days=7,
                bump_unread_on_remind=True,
            )
    else:
        pace_status = "on_track"
        pace_label = "Đúng tiến độ"
        action_type = "none"
        pace_msg = (
            f"Bạn đang duy trì nhịp học ổn định: thực tế {actual_pct}% ({completed_items}/{total_items} học liệu) "
            f"so với dự kiến {expected_pct}%. Tiếp tục giữ mức {plan.hours_per_week} giờ/tuần để hoàn thành đúng mục tiêu!"
        )

    # Mục 11: Phân bổ các học liệu còn lại theo Ngày / Tuần / Tháng
    schedule = _allocate_schedule_buckets(
        remaining_items=remaining_items,
        hours_per_week=plan.hours_per_week,
        study_days_per_week=plan.study_days_per_week,
        plan_mode=plan.plan_mode,
    )

    return {
        "plan_id": plan.id,
        "hours_per_week": plan.hours_per_week,
        "study_days_per_week": plan.study_days_per_week,
        "plan_mode": plan.plan_mode,
        "start_date": start_dt,
        "target_end_date": target_dt,
        "last_adjusted_at": plan.last_adjusted_at,
        "total_course_minutes": total_course_minutes,
        "total_course_hours": round(total_course_minutes / 60.0, 1),
        "completed_minutes": completed_minutes,
        "remaining_minutes": remaining_minutes,
        "remaining_hours": remaining_hours,
        "estimated_weeks_to_finish": estimated_weeks_to_finish,
        "topic_durations": topic_durations,
        "pace": {
            "status": pace_status,
            "status_label": pace_label,
            "actual_progress_percent": actual_pct,
            "expected_progress_percent": expected_pct,
            "delta_percent": delta_pct,
            "days_since_last_activity": days_since_last,
            "remaining_days": remaining_days,
            "required_hours_per_week": required_hours_per_week,
            "message": pace_msg,
            "action_type": action_type,
            "advanced_suggestions": advanced_suggestions if pace_status == "ahead" else [],
        },
        "schedule": schedule,
    }


def _allocate_schedule_buckets(
    remaining_items: list,
    hours_per_week: float,
    study_days_per_week: int,
    plan_mode: str,
) -> list:
    """Phân bổ danh sách bài học chưa hoàn thành thành các khối Ngày / Tuần / Tháng."""
    if not remaining_items:
        return []

    today = _now_vn().date()
    mins_per_week = max(30, int(round(hours_per_week * 60)))
    days_per_week = max(1, min(7, study_days_per_week))

    if plan_mode == "daily":
        bucket_capacity = max(15, int(round(mins_per_week / days_per_week)))
        step_days = max(1, int(round(7 / days_per_week)))
    elif plan_mode == "monthly":
        bucket_capacity = mins_per_week * 4
        step_days = 30
    else:  # weekly
        bucket_capacity = mins_per_week
        step_days = 7

    buckets = []
    current_items = []
    current_mins = 0
    bucket_idx = 1

    def _flush_bucket(idx, items_list, mins_sum):
        start_d = today + timedelta(days=(idx - 1) * step_days)
        end_d = start_d + timedelta(days=max(0, step_days - 1))
        if plan_mode == "daily":
            label = f"Buổi {idx}"
            date_range = start_d.strftime("%d/%m/%Y")
        elif plan_mode == "monthly":
            label = f"Tháng {idx}"
            date_range = f"{start_d.strftime('%d/%m')} – {end_d.strftime('%d/%m/%Y')}"
        else:
            label = f"Tuần {idx}"
            date_range = f"{start_d.strftime('%d/%m')} – {end_d.strftime('%d/%m/%Y')}"
        buckets.append(
            {
                "bucket_index": idx,
                "label": label,
                "date_range": date_range,
                "total_minutes": mins_sum,
                "item_count": len(items_list),
                "items": items_list,
            }
        )

    for it in remaining_items:
        item_mins = it["estimated_minutes"]
        if current_items and (current_mins + item_mins > bucket_capacity):
            _flush_bucket(bucket_idx, current_items, current_mins)
            bucket_idx += 1
            current_items = []
            current_mins = 0
        current_items.append(it)
        current_mins += item_mins

    if current_items:
        _flush_bucket(bucket_idx, current_items, current_mins)

    return buckets[:12]


def rebalance_study_plan(db: Session, user_id: int):
    """
    Tự động điều chỉnh & phân bổ lại kế hoạch khi người học chậm/trễ tiến độ (Mục 14):
    - Đặt lại mốc thời gian hợp lý từ hôm nay dựa trên khối lượng còn lại và quỹ giờ/tuần.
    """
    overview = build_study_plan_overview(db, user_id, trigger_notifications=False)
    plan = db.query(StudyPlan).filter(StudyPlan.user_id == user_id).first()
    if not plan:
        return overview

    now_utc = datetime.utcnow()
    remaining_hours = overview["remaining_hours"]
    weeks_needed = max(1, math.ceil(remaining_hours / max(plan.hours_per_week, 0.5)))

    # Tính lại ngày mục tiêu mới đủ thời gian hoàn thành phần còn lại
    plan.target_end_date = now_utc + timedelta(weeks=weeks_needed)
    # Dịch start_date tương ứng với tỷ lệ đã hoàn thành để expected_progress khớp thực tế từ hôm nay
    actual_ratio = overview["pace"]["actual_progress_percent"] / 100.0
    if 0.0 < actual_ratio < 0.99:
        remaining_secs = (plan.target_end_date - now_utc).total_seconds()
        total_secs = remaining_secs / (1.0 - actual_ratio)
        plan.start_date = plan.target_end_date - timedelta(seconds=total_secs)
    else:
        plan.start_date = now_utc

    plan.last_adjusted_at = now_utc
    db.commit()

    _ensure_student_notification(
        db,
        user_id,
        title="Đã phân bổ lại kế hoạch học tập của bạn",
        message=f"Hệ thống đã điều chỉnh lại lịch học cho phần kiến thức còn lại ({remaining_hours} giờ), mục tiêu hoàn thành mới vào {plan.target_end_date.strftime('%d/%m/%Y')}.",
        notif_type="info",
    )
    return build_study_plan_overview(db, user_id, trigger_notifications=False)
