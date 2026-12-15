"""Auto-migration an toàn (idempotent) khi khởi động ứng dụng."""
import json
import logging
from sqlalchemy import text
from sqlalchemy.engine import Engine

logger = logging.getLogger(__name__)

# Chuỗi kiến thức tiên quyết chuẩn sư phạm theo slug môn Cơ sở dữ liệu
DEFAULT_TOPIC_PREREQUISITES_BY_SLUG = {
    "gioi-thieu-csdl": [],
    "mo-hinh-er": ["gioi-thieu-csdl"],
    "mo-hinh-quan-he": ["mo-hinh-er"],
    "sql-co-ban": ["mo-hinh-quan-he"],
    "sql-nang-cao": ["sql-co-ban"],
    "chuan-hoa": ["mo-hinh-quan-he"],
    "giao-dich": ["sql-co-ban"],
    "chi-muc-toi-uu": ["sql-nang-cao", "chuan-hoa"],
    "nosql": ["gioi-thieu-csdl"],
}


def _column_exists(conn, table_name: str, column_name: str) -> bool:
    result = conn.execute(
        text(
            """
            SELECT COUNT(*)
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = :table_name
              AND COLUMN_NAME = :column_name
            """
        ),
        {"table_name": table_name, "column_name": column_name},
    )
    return (result.scalar() or 0) > 0


def _index_exists(conn, table_name: str, index_name: str) -> bool:
    result = conn.execute(
        text(
            """
            SELECT COUNT(*)
            FROM INFORMATION_SCHEMA.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = :table_name
              AND INDEX_NAME = :index_name
            """
        ),
        {"table_name": table_name, "index_name": index_name},
    )
    return (result.scalar() or 0) > 0


def run_safe_migrations(engine: Engine) -> None:
    """Kiểm tra và bổ sung các cột/dữ liệu mặc định còn thiếu mà không ảnh hưởng dữ liệu cũ."""
    try:
        with engine.begin() as conn:
            # 1. Bổ sung cột prerequisite_topic_ids cho bảng topics
            if not _column_exists(conn, "topics", "prerequisite_topic_ids"):
                conn.execute(
                    text("ALTER TABLE topics ADD COLUMN prerequisite_topic_ids JSON NULL AFTER order_index")
                )
                logger.info("Đã thêm cột topics.prerequisite_topic_ids")

            # 2. Bổ sung cột score_breakdown cho bảng recommendations
            if not _column_exists(conn, "recommendations", "score_breakdown"):
                conn.execute(
                    text("ALTER TABLE recommendations ADD COLUMN score_breakdown JSON NULL AFTER reason")
                )
                logger.info("Đã thêm cột recommendations.score_breakdown")

            # 2b. Bổ sung cột video_url cho bảng learning_items (nhúng video YouTube)
            if not _column_exists(conn, "learning_items", "video_url"):
                conn.execute(
                    text("ALTER TABLE learning_items ADD COLUMN video_url VARCHAR(1000) NULL AFTER content_url")
                )
                logger.info("Đã thêm cột learning_items.video_url")

            # 3. Khởi tạo dữ liệu kiến thức tiên quyết mặc định nếu toàn bộ topics đang NULL
            null_check = conn.execute(
                text("SELECT COUNT(*) FROM topics WHERE prerequisite_topic_ids IS NOT NULL")
            ).scalar()
            if (null_check or 0) == 0:
                rows = conn.execute(text("SELECT id, slug FROM topics")).fetchall()
                slug_to_id = {row[1]: row[0] for row in rows}
                for tid, slug in rows:
                    prereq_slugs = DEFAULT_TOPIC_PREREQUISITES_BY_SLUG.get(slug, [])
                    prereq_ids = [slug_to_id[s] for s in prereq_slugs if s in slug_to_id]
                    conn.execute(
                        text("UPDATE topics SET prerequisite_topic_ids = :prereqs WHERE id = :tid"),
                        {"prereqs": json.dumps(prereq_ids), "tid": tid},
                    )
                logger.info("Đã khởi tạo chuỗi kiến thức tiên quyết mặc định cho bảng topics")

            # 4. Tạo bảng study_plans cho Kế hoạch học tập cá nhân (Nhóm 2 - Mục 11-15)
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS study_plans (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        user_id INT NOT NULL UNIQUE,
                        hours_per_week FLOAT NOT NULL DEFAULT 4.0,
                        study_days_per_week INT NOT NULL DEFAULT 4,
                        plan_mode ENUM('daily', 'weekly', 'monthly') NOT NULL DEFAULT 'weekly',
                        start_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                        target_end_date DATETIME NULL,
                        last_adjusted_at DATETIME NULL,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        CONSTRAINT fk_study_plans_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )

            # 5. Tạo các bảng Gamification (Nhóm 3 - Mục 16-22, 40)
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS point_rules (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        rule_key VARCHAR(100) NOT NULL UNIQUE,
                        title VARCHAR(255) NOT NULL,
                        description VARCHAR(500) NULL,
                        points INT NOT NULL DEFAULT 10,
                        is_active BOOLEAN DEFAULT TRUE,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS point_transactions (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        user_id INT NOT NULL,
                        rule_key VARCHAR(100) NOT NULL,
                        points INT NOT NULL,
                        reason VARCHAR(500) NOT NULL,
                        reference_key VARCHAR(150) NOT NULL,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        UNIQUE KEY uq_user_point_ref (user_id, reference_key),
                        INDEX idx_pt_user_created (user_id, created_at),
                        CONSTRAINT fk_pt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS badges (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        code VARCHAR(100) NOT NULL UNIQUE,
                        name VARCHAR(255) NOT NULL,
                        description VARCHAR(500) NOT NULL,
                        category ENUM('achievement', 'improvement', 'consistency', 'mastery') DEFAULT 'achievement',
                        icon VARCHAR(50) DEFAULT 'trophy',
                        color VARCHAR(30) DEFAULT '#2583E8',
                        criteria_type VARCHAR(100) NOT NULL,
                        criteria_value INT NOT NULL DEFAULT 1,
                        points_reward INT NOT NULL DEFAULT 50,
                        is_active BOOLEAN DEFAULT TRUE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS user_badges (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        user_id INT NOT NULL,
                        badge_id INT NOT NULL,
                        awarded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        UNIQUE KEY uq_user_badge (user_id, badge_id),
                        CONSTRAINT fk_ub_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                        CONSTRAINT fk_ub_badge FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )

            # Seed quy tắc cộng điểm mặc định nếu chưa có
            rules_count = conn.execute(text("SELECT COUNT(*) FROM point_rules")).scalar() or 0
            if rules_count == 0:
                default_rules = [
                    ("lesson_completed", "Hoàn thành bài học lý thuyết", "Cộng điểm khi hoàn thành 1 tài liệu hoặc bài giảng", 25),
                    ("flashcard_completed", "Hoàn thành bộ thẻ Flashcard", "Cộng điểm khi ôn tập xong 1 bộ thẻ ghi nhớ", 20),
                    ("quiz_passed", "Vượt qua bài kiểm tra Quiz", "Cộng điểm khi đạt điểm chuẩn của bài kiểm tra", 40),
                    ("quiz_high_score", "Đạt điểm Quiz xuất sắc (>= 80đ)", "Điểm thưởng thêm khi đạt từ 80 điểm trở lên", 30),
                    ("quiz_improvement", "Ghi nhận tiến bộ rõ rệt (+15đ)", "Thưởng đặc biệt khi ôn tập và tăng ít nhất 15 điểm ở chủ đề yếu", 60),
                    ("micro_goal_completed", "Hoàn thành mục tiêu nhỏ vừa sức", "Khuyến khích sinh viên hoàn thành từng bước nhỏ", 35),
                    ("streak_bonus", "Duy trì chuỗi ngày học liên tiếp", "Thưởng khi đạt mốc chuỗi 3, 7 hoặc 14 ngày học liên tiếp", 45),
                ]
                for rkey, title, desc, pts in default_rules:
                    conn.execute(
                        text(
                            "INSERT IGNORE INTO point_rules (rule_key, title, description, points, is_active) "
                            "VALUES (:k, :t, :d, :p, TRUE)"
                        ),
                        {"k": rkey, "t": title, "d": desc, "p": pts},
                    )

            # Seed danh hiệu mặc định nếu chưa có
            badges_count = conn.execute(text("SELECT COUNT(*) FROM badges")).scalar() or 0
            if badges_count == 0:
                default_badges = [
                    ("first_step", "Khởi đầu vững chắc", "Hoàn thành bài học đầu tiên trong hệ thống", "achievement", "rocket", "#2583E8", "completed_items", 1, 30),
                    ("diligent_10", "Chăm chỉ bền bỉ", "Hoàn thành 10 học liệu môn Cơ sở dữ liệu", "achievement", "book", "#1769D2", "completed_items", 10, 60),
                    ("scholar_25", "Học giả Cơ sở dữ liệu", "Hoàn thành 25 học liệu trở lên", "mastery", "academic", "#21B89A", "completed_items", 25, 120),
                    ("quiz_ace", "Chinh phục Trắc nghiệm", "Đạt từ 80 điểm trở lên trong một bài kiểm tra Quiz", "mastery", "star", "#FFA43B", "high_quiz_count", 1, 50),
                    ("rising_star", "Bứt phá ngoạn mục", "Cải thiện ít nhất 15 điểm sau khi ôn tập lại một chủ đề từng chưa đạt", "improvement", "trending", "#10B981", "improved_topics", 1, 80),
                    ("steady_streak", "Kiên trì mỗi ngày", "Duy trì chuỗi học tập ít nhất 3 ngày liên tiếp", "consistency", "fire", "#F97316", "streak_days", 3, 60),
                    ("step_by_step", "Vượt khó từng bước", "Hoàn thành ít nhất 1 bài ôn tập củng cố kiến thức nền tảng", "improvement", "shield", "#0EA5E9", "micro_goals_done", 1, 50),
                    ("xp_master", "Tinh thông Hệ quản trị", "Tích lũy từ 1.000 điểm thưởng (XP) trở lên", "mastery", "trophy", "#8B5CF6", "total_points", 1000, 100),
                ]
                for code, name, desc, cat, icon, color, ctype, cval, rew in default_badges:
                    conn.execute(
                        text(
                            "INSERT IGNORE INTO badges (code, name, description, category, icon, color, criteria_type, criteria_value, points_reward, is_active) "
                            "VALUES (:code, :name, :desc, :cat, :icon, :color, :ctype, :cval, :rew, TRUE)"
                        ),
                        {
                            "code": code,
                            "name": name,
                            "desc": desc,
                            "cat": cat,
                            "icon": icon,
                            "color": color,
                            "ctype": ctype,
                            "cval": cval,
                            "rew": rew,
                        },
                    )

            # 6. Tạo các bảng Học tập cộng đồng, Nhóm học tập, Diễn đàn & Kiểm duyệt (Nhóm 4 - Mục 23-30)
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS study_groups (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        name VARCHAR(255) NOT NULL,
                        description TEXT NULL,
                        topic_id INT NULL,
                        invite_code VARCHAR(20) NOT NULL UNIQUE,
                        created_by INT NOT NULL,
                        is_public BOOLEAN DEFAULT TRUE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        CONSTRAINT fk_sg_topic FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE SET NULL,
                        CONSTRAINT fk_sg_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS study_group_members (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        group_id INT NOT NULL,
                        user_id INT NOT NULL,
                        role ENUM('leader', 'member') NOT NULL DEFAULT 'member',
                        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        UNIQUE KEY uq_group_member (group_id, user_id),
                        CONSTRAINT fk_sgm_group FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
                        CONSTRAINT fk_sgm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS group_messages (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        group_id INT NOT NULL,
                        user_id INT NOT NULL,
                        content TEXT NOT NULL,
                        message_type ENUM('message', 'question', 'resource') NOT NULL DEFAULT 'message',
                        attachment_url VARCHAR(500) NULL,
                        attachment_name VARCHAR(255) NULL,
                        is_hidden BOOLEAN DEFAULT FALSE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_gm_group_created (group_id, created_at),
                        CONSTRAINT fk_gm_group FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE,
                        CONSTRAINT fk_gm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS forum_posts (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        topic_id INT NULL,
                        user_id INT NOT NULL,
                        title VARCHAR(300) NOT NULL,
                        content TEXT NOT NULL,
                        views_count INT DEFAULT 0,
                        is_resolved BOOLEAN DEFAULT FALSE,
                        is_hidden BOOLEAN DEFAULT FALSE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        INDEX idx_fp_topic_created (topic_id, created_at),
                        CONSTRAINT fk_fp_topic FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE SET NULL,
                        CONSTRAINT fk_fp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS forum_comments (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        post_id INT NOT NULL,
                        user_id INT NOT NULL,
                        parent_id INT NULL,
                        content TEXT NOT NULL,
                        mentioned_user_ids JSON NULL,
                        is_helpful BOOLEAN DEFAULT FALSE,
                        helpful_count INT DEFAULT 0,
                        is_hidden BOOLEAN DEFAULT FALSE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_fc_post (post_id, created_at),
                        CONSTRAINT fk_fc_post FOREIGN KEY (post_id) REFERENCES forum_posts(id) ON DELETE CASCADE,
                        CONSTRAINT fk_fc_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                        CONSTRAINT fk_fc_parent FOREIGN KEY (parent_id) REFERENCES forum_comments(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS comment_helpful_votes (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        comment_id INT NOT NULL,
                        user_id INT NOT NULL,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        UNIQUE KEY uq_comment_helpful_vote (comment_id, user_id),
                        CONSTRAINT fk_chv_comment FOREIGN KEY (comment_id) REFERENCES forum_comments(id) ON DELETE CASCADE,
                        CONSTRAINT fk_chv_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS content_reports (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        reporter_id INT NOT NULL,
                        target_type ENUM('forum_post', 'forum_comment', 'group_message') NOT NULL,
                        target_id INT NOT NULL,
                        reason VARCHAR(500) NOT NULL,
                        status ENUM('pending', 'resolved_hidden', 'dismissed') NOT NULL DEFAULT 'pending',
                        reviewed_by INT NULL,
                        review_note VARCHAR(500) NULL,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        reviewed_at DATETIME NULL,
                        INDEX idx_cr_status (status, created_at),
                        CONSTRAINT fk_cr_reporter FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
                        CONSTRAINT fk_cr_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )

            # 7. Bảng quản lý phiên đăng nhập (Nhóm 5 - Mục 34)
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS user_sessions (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        user_id INT NOT NULL,
                        jti VARCHAR(64) NOT NULL UNIQUE,
                        ip_address VARCHAR(64) NULL,
                        user_agent VARCHAR(255) NULL,
                        is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        expires_at DATETIME NOT NULL,
                        revoked_at DATETIME NULL,
                        INDEX idx_us_user_revoked (user_id, is_revoked),
                        CONSTRAINT fk_us_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )

            # 8. Composite Indexes tối ưu truy vấn MySQL (Nhóm 5 - Mục 32)
            # 7b. Bảng Kết bạn & Nhắn tin 1-1 cho Cộng đồng học tập
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS friendships (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        requester_id INT NOT NULL,
                        addressee_id INT NOT NULL,
                        status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        UNIQUE KEY uq_friendship_pair (requester_id, addressee_id),
                        INDEX idx_fr_addressee_status (addressee_id, status),
                        CONSTRAINT fk_fr_requester FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
                        CONSTRAINT fk_fr_addressee FOREIGN KEY (addressee_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS direct_messages (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        sender_id INT NOT NULL,
                        receiver_id INT NOT NULL,
                        content TEXT NOT NULL,
                        is_read BOOLEAN NOT NULL DEFAULT FALSE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_dm_pair_created (sender_id, receiver_id, created_at),
                        INDEX idx_dm_receiver_read (receiver_id, is_read),
                        CONSTRAINT fk_dm_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
                        CONSTRAINT fk_dm_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """
                )
            )
            if not _column_exists(conn, "direct_messages", "attachment_url"):
                conn.execute(text("ALTER TABLE direct_messages ADD COLUMN attachment_url VARCHAR(500) NULL AFTER content"))
            if not _column_exists(conn, "direct_messages", "attachment_name"):
                conn.execute(text("ALTER TABLE direct_messages ADD COLUMN attachment_name VARCHAR(255) NULL AFTER attachment_url"))
            if not _column_exists(conn, "direct_messages", "attachment_type"):
                conn.execute(text("ALTER TABLE direct_messages ADD COLUMN attachment_type VARCHAR(20) NULL AFTER attachment_name"))
            composite_indexes = [
                ("learning_sessions", "idx_ls_user_status", "CREATE INDEX idx_ls_user_status ON learning_sessions (user_id, status)"),
                ("quiz_results", "idx_qr_user_taken", "CREATE INDEX idx_qr_user_taken ON quiz_results (user_id, taken_at)"),
                ("recommendations", "idx_rec_user_score", "CREATE INDEX idx_rec_user_score ON recommendations (user_id, score)"),
                ("notifications", "idx_notif_user_read", "CREATE INDEX idx_notif_user_read ON notifications (user_id, is_read, created_at)"),
                ("flashcard_logs", "idx_fl_user_answered", "CREATE INDEX idx_fl_user_answered ON flashcard_logs (user_id, answered_at)"),
            ]
            for tbl, idx_name, ddl in composite_indexes:
                if not _index_exists(conn, tbl, idx_name):
                    conn.execute(text(ddl))
                    logger.info("Đã tạo chỉ mục tối ưu %s trên bảng %s", idx_name, tbl)
    except Exception as exc:
        logger.warning("Không thể chạy auto-migration khi khởi động: %s", exc)
