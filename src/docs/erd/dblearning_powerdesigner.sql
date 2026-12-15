-- ======================================================================
-- DB LEARNING - COMPLETE PHYSICAL SCHEMA FOR POWERDESIGNER / WORKBENCH
-- Total: 33 Tables (Synchronized 100% with backend/app/models/models.py)
-- Tables are sorted in exact parent-child dependency order (Level 0 -> 3)
-- ======================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ======================================================================
-- LEVEL 0: ROOT ENTITIES (5 TABLES)
-- ======================================================================

-- 1. Table: users
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `contact_email` varchar(255) DEFAULT NULL,
  `phone_number` varchar(20) DEFAULT NULL,
  `avatar_url` text DEFAULT NULL,
  `role` enum('student','admin') DEFAULT 'student',
  `is_active` tinyint(1) DEFAULT '1',
  `lock_reason` varchar(500) DEFAULT NULL,
  `locked_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Table: topics
DROP TABLE IF EXISTS `topics`;
CREATE TABLE `topics` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `icon` varchar(100) DEFAULT 'book',
  `color` varchar(20) DEFAULT '#6366f1',
  `order_index` int DEFAULT '0',
  `prerequisite_topic_ids` json DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_topics_name` (`name`),
  UNIQUE KEY `uq_topics_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Table: surveys
DROP TABLE IF EXISTS `surveys`;
CREATE TABLE `surveys` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `status` enum('draft','published','archived') DEFAULT 'draft',
  `is_active` tinyint(1) DEFAULT '0',
  `version` int DEFAULT '1',
  `time_limit_minutes` int DEFAULT '15',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Table: point_rules
DROP TABLE IF EXISTS `point_rules`;
CREATE TABLE `point_rules` (
  `id` int NOT NULL AUTO_INCREMENT,
  `rule_key` varchar(100) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `points` int NOT NULL DEFAULT '10',
  `is_active` tinyint(1) DEFAULT '1',
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_point_rules_key` (`rule_key`),
  KEY `idx_point_rules_key` (`rule_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Table: badges
DROP TABLE IF EXISTS `badges`;
CREATE TABLE `badges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(100) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` varchar(500) NOT NULL,
  `category` enum('achievement','improvement','consistency','mastery') DEFAULT 'achievement',
  `icon` varchar(50) DEFAULT 'trophy',
  `color` varchar(30) DEFAULT '#2583E8',
  `criteria_type` varchar(100) NOT NULL,
  `criteria_value` int NOT NULL DEFAULT '1',
  `points_reward` int NOT NULL DEFAULT '50',
  `is_active` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_badges_code` (`code`),
  KEY `idx_badges_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ======================================================================
-- LEVEL 1: DIRECT CHILDREN OF ROOT ENTITIES (15 TABLES)
-- ======================================================================

-- 6. Table: user_sessions
DROP TABLE IF EXISTS `user_sessions`;
CREATE TABLE `user_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `jti` varchar(64) NOT NULL,
  `ip_address` varchar(64) DEFAULT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `is_revoked` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_sessions_jti` (`jti`),
  KEY `idx_user_sessions_user` (`user_id`),
  KEY `idx_user_sessions_revoked` (`is_revoked`),
  CONSTRAINT `fk_user_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Table: notifications
DROP TABLE IF EXISTS `notifications`;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `type` varchar(50) DEFAULT 'info',
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user` (`user_id`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Table: learning_profiles
DROP TABLE IF EXISTS `learning_profiles`;
CREATE TABLE `learning_profiles` (
  `user_id` int NOT NULL,
  `topic_scores` json DEFAULT NULL,
  `difficulty_distribution` json DEFAULT NULL,
  `preferred_difficulty` enum('beginner','intermediate','advanced') DEFAULT 'beginner',
  `profile_vector` json DEFAULT NULL,
  `total_study_hours` float DEFAULT '0',
  `total_items_completed` int DEFAULT '0',
  `total_quizzes_taken` int DEFAULT '0',
  `avg_quiz_score` float DEFAULT '0',
  `learning_streak` int DEFAULT '1',
  `active_dates` json DEFAULT NULL,
  `is_onboarded` tinyint(1) DEFAULT '0',
  `last_updated` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_learning_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Table: learning_paths
DROP TABLE IF EXISTS `learning_paths`;
CREATE TABLE `learning_paths` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(500) DEFAULT 'Lo trinh hoc cua toi',
  `item_sequence` json DEFAULT NULL,
  `progress_percent` float DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_learning_paths_user` (`user_id`),
  CONSTRAINT `fk_learning_paths_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Table: study_plans
DROP TABLE IF EXISTS `study_plans`;
CREATE TABLE `study_plans` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `hours_per_week` float NOT NULL DEFAULT '4',
  `study_days_per_week` int NOT NULL DEFAULT '4',
  `plan_mode` enum('daily','weekly','monthly') NOT NULL DEFAULT 'weekly',
  `start_date` datetime DEFAULT CURRENT_TIMESTAMP,
  `target_end_date` datetime DEFAULT NULL,
  `last_adjusted_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_study_plans_user` (`user_id`),
  CONSTRAINT `fk_study_plans_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Table: point_transactions
DROP TABLE IF EXISTS `point_transactions`;
CREATE TABLE `point_transactions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `rule_key` varchar(100) NOT NULL,
  `points` int NOT NULL,
  `reason` varchar(500) NOT NULL,
  `reference_key` varchar(150) NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_point_ref` (`user_id`,`reference_key`),
  KEY `idx_point_transactions_user` (`user_id`),
  KEY `idx_point_transactions_created` (`created_at`),
  CONSTRAINT `fk_point_transactions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Table: user_badges
DROP TABLE IF EXISTS `user_badges`;
CREATE TABLE `user_badges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `badge_id` int NOT NULL,
  `awarded_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_badge` (`user_id`,`badge_id`),
  KEY `idx_user_badges_user` (`user_id`),
  KEY `idx_user_badges_badge` (`badge_id`),
  CONSTRAINT `fk_user_badges_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_user_badges_badge` FOREIGN KEY (`badge_id`) REFERENCES `badges` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Table: friendships
DROP TABLE IF EXISTS `friendships`;
CREATE TABLE `friendships` (
  `id` int NOT NULL AUTO_INCREMENT,
  `requester_id` int NOT NULL,
  `addressee_id` int NOT NULL,
  `status` enum('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_friendship_pair` (`requester_id`,`addressee_id`),
  KEY `idx_friendships_requester` (`requester_id`),
  KEY `idx_friendships_addressee` (`addressee_id`),
  KEY `idx_friendships_status` (`status`),
  CONSTRAINT `fk_friendships_requester` FOREIGN KEY (`requester_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_friendships_addressee` FOREIGN KEY (`addressee_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Table: direct_messages
DROP TABLE IF EXISTS `direct_messages`;
CREATE TABLE `direct_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sender_id` int NOT NULL,
  `receiver_id` int NOT NULL,
  `content` text NOT NULL,
  `attachment_url` varchar(500) DEFAULT NULL,
  `attachment_name` varchar(255) DEFAULT NULL,
  `attachment_type` varchar(20) DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_direct_messages_sender` (`sender_id`),
  KEY `idx_direct_messages_receiver` (`receiver_id`),
  KEY `idx_direct_messages_created` (`created_at`),
  CONSTRAINT `fk_direct_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_direct_messages_receiver` FOREIGN KEY (`receiver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Table: content_reports
DROP TABLE IF EXISTS `content_reports`;
CREATE TABLE `content_reports` (
  `id` int NOT NULL AUTO_INCREMENT,
  `reporter_id` int NOT NULL,
  `target_type` enum('forum_post','forum_comment','group_message') NOT NULL,
  `target_id` int NOT NULL,
  `reason` varchar(500) NOT NULL,
  `status` enum('pending','resolved_hidden','dismissed') NOT NULL DEFAULT 'pending',
  `reviewed_by` int DEFAULT NULL,
  `review_note` varchar(500) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_content_reports_reporter` (`reporter_id`),
  KEY `idx_content_reports_reviewer` (`reviewed_by`),
  KEY `idx_content_reports_target` (`target_id`),
  KEY `idx_content_reports_status` (`status`),
  CONSTRAINT `fk_content_reports_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_content_reports_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Table: learning_items
DROP TABLE IF EXISTS `learning_items`;
CREATE TABLE `learning_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `topic_id` int NOT NULL,
  `title` varchar(500) NOT NULL,
  `description` text DEFAULT NULL,
  `content_type` enum('document','video','flashcard_set','quiz') NOT NULL,
  `difficulty` enum('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
  `content_url` varchar(1000) DEFAULT NULL,
  `video_url` varchar(1000) DEFAULT NULL,
  `keywords` json DEFAULT NULL,
  `tfidf_vector` json DEFAULT NULL,
  `content_body` longtext DEFAULT NULL,
  `estimated_minutes` int DEFAULT '15',
  `view_count` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_learning_items_topic` (`topic_id`),
  KEY `idx_learning_items_type` (`content_type`),
  KEY `idx_learning_items_difficulty` (`difficulty`),
  CONSTRAINT `fk_learning_items_topic` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Table: study_groups
DROP TABLE IF EXISTS `study_groups`;
CREATE TABLE `study_groups` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `topic_id` int DEFAULT NULL,
  `invite_code` varchar(20) NOT NULL,
  `created_by` int NOT NULL,
  `is_public` tinyint(1) DEFAULT '1',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_study_groups_invite` (`invite_code`),
  KEY `idx_study_groups_topic` (`topic_id`),
  KEY `idx_study_groups_creator` (`created_by`),
  CONSTRAINT `fk_study_groups_topic` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_study_groups_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Table: forum_posts
DROP TABLE IF EXISTS `forum_posts`;
CREATE TABLE `forum_posts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `topic_id` int DEFAULT NULL,
  `user_id` int NOT NULL,
  `title` varchar(300) NOT NULL,
  `content` text NOT NULL,
  `views_count` int DEFAULT '0',
  `is_resolved` tinyint(1) DEFAULT '0',
  `is_hidden` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_forum_posts_topic` (`topic_id`),
  KEY `idx_forum_posts_user` (`user_id`),
  KEY `idx_forum_posts_created` (`created_at`),
  CONSTRAINT `fk_forum_posts_topic` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_forum_posts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Table: survey_questions
DROP TABLE IF EXISTS `survey_questions`;
CREATE TABLE `survey_questions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `survey_id` int NOT NULL,
  `content` text NOT NULL,
  `question_type` enum('single_choice','multiple_choice','rating','text') NOT NULL,
  `category` enum('knowledge','goal','interest','self_assessment') NOT NULL,
  `topic_id` int DEFAULT NULL,
  `difficulty` enum('beginner','intermediate','advanced') DEFAULT NULL,
  `weight` float DEFAULT '1',
  `is_required` tinyint(1) DEFAULT '1',
  `order_index` int DEFAULT '0',
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_survey_questions_survey` (`survey_id`),
  KEY `idx_survey_questions_topic` (`topic_id`),
  CONSTRAINT `fk_survey_questions_survey` FOREIGN KEY (`survey_id`) REFERENCES `surveys` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_survey_questions_topic` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Table: survey_attempts
DROP TABLE IF EXISTS `survey_attempts`;
CREATE TABLE `survey_attempts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `survey_id` int NOT NULL,
  `user_id` int NOT NULL,
  `started_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `completed_at` datetime DEFAULT NULL,
  `status` enum('in_progress','completed','abandoned') DEFAULT 'in_progress',
  `total_score` float DEFAULT '0',
  `analysis_result` json DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_survey_attempts_survey` (`survey_id`),
  KEY `idx_survey_attempts_user` (`user_id`),
  CONSTRAINT `fk_survey_attempts_survey` FOREIGN KEY (`survey_id`) REFERENCES `surveys` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_survey_attempts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ======================================================================
-- LEVEL 2: CHILDREN OF LEVEL 1 ENTITIES (8 TABLES)
-- ======================================================================

-- 21. Table: flashcards
DROP TABLE IF EXISTS `flashcards`;
CREATE TABLE `flashcards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `item_id` int NOT NULL,
  `question` text NOT NULL,
  `answer` text NOT NULL,
  `hint` varchar(500) DEFAULT NULL,
  `order_index` int DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_flashcards_item` (`item_id`),
  CONSTRAINT `fk_flashcards_item` FOREIGN KEY (`item_id`) REFERENCES `learning_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. Table: quizzes
DROP TABLE IF EXISTS `quizzes`;
CREATE TABLE `quizzes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `item_id` int DEFAULT NULL,
  `title` varchar(500) NOT NULL,
  `description` text DEFAULT NULL,
  `time_limit_minutes` int DEFAULT '30',
  `pass_score` int DEFAULT '60',
  `shuffle_questions` tinyint(1) DEFAULT '1',
  `total_questions` int DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_quizzes_item` (`item_id`),
  CONSTRAINT `fk_quizzes_item` FOREIGN KEY (`item_id`) REFERENCES `learning_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. Table: learning_sessions
DROP TABLE IF EXISTS `learning_sessions`;
CREATE TABLE `learning_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `item_id` int NOT NULL,
  `started_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `ended_at` datetime DEFAULT NULL,
  `duration_seconds` int DEFAULT '0',
  `completion_rate` float DEFAULT '0',
  `interaction_score` float DEFAULT '0',
  `status` enum('in_progress','completed','abandoned') DEFAULT 'in_progress',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_item` (`user_id`,`item_id`),
  KEY `idx_learning_sessions_user` (`user_id`),
  KEY `idx_learning_sessions_item` (`item_id`),
  CONSTRAINT `fk_learning_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_learning_sessions_item` FOREIGN KEY (`item_id`) REFERENCES `learning_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. Table: recommendations
DROP TABLE IF EXISTS `recommendations`;
CREATE TABLE `recommendations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `item_id` int NOT NULL,
  `score` float NOT NULL DEFAULT '0',
  `reason` varchar(500) DEFAULT NULL,
  `score_breakdown` json DEFAULT NULL,
  `rec_type` enum('content','path','review','cold_start') DEFAULT 'content',
  `rank_position` int NOT NULL DEFAULT '1',
  `is_clicked` tinyint(1) DEFAULT '0',
  `generated_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `clicked_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_recommendations_user` (`user_id`),
  KEY `idx_recommendations_item` (`item_id`),
  CONSTRAINT `fk_recommendations_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_recommendations_item` FOREIGN KEY (`item_id`) REFERENCES `learning_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 25. Table: study_group_members
DROP TABLE IF EXISTS `study_group_members`;
CREATE TABLE `study_group_members` (
  `id` int NOT NULL AUTO_INCREMENT,
  `group_id` int NOT NULL,
  `user_id` int NOT NULL,
  `role` enum('leader','member') NOT NULL DEFAULT 'member',
  `joined_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_group_member` (`group_id`,`user_id`),
  KEY `idx_study_group_members_group` (`group_id`),
  KEY `idx_study_group_members_user` (`user_id`),
  CONSTRAINT `fk_study_group_members_group` FOREIGN KEY (`group_id`) REFERENCES `study_groups` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_study_group_members_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. Table: group_messages
DROP TABLE IF EXISTS `group_messages`;
CREATE TABLE `group_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `group_id` int NOT NULL,
  `user_id` int NOT NULL,
  `content` text NOT NULL,
  `message_type` enum('message','question','resource') NOT NULL DEFAULT 'message',
  `attachment_url` varchar(500) DEFAULT NULL,
  `attachment_name` varchar(255) DEFAULT NULL,
  `is_hidden` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_group_messages_group` (`group_id`),
  KEY `idx_group_messages_user` (`user_id`),
  KEY `idx_group_messages_created` (`created_at`),
  CONSTRAINT `fk_group_messages_group` FOREIGN KEY (`group_id`) REFERENCES `study_groups` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_group_messages_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 27. Table: forum_comments
DROP TABLE IF EXISTS `forum_comments`;
CREATE TABLE `forum_comments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `post_id` int NOT NULL,
  `user_id` int NOT NULL,
  `parent_id` int DEFAULT NULL,
  `content` text NOT NULL,
  `mentioned_user_ids` json DEFAULT NULL,
  `is_helpful` tinyint(1) DEFAULT '0',
  `helpful_count` int DEFAULT '0',
  `is_hidden` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_forum_comments_post` (`post_id`),
  KEY `idx_forum_comments_user` (`user_id`),
  KEY `idx_forum_comments_parent` (`parent_id`),
  CONSTRAINT `fk_forum_comments_post` FOREIGN KEY (`post_id`) REFERENCES `forum_posts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_forum_comments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_forum_comments_parent` FOREIGN KEY (`parent_id`) REFERENCES `forum_comments` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 28. Table: survey_options
DROP TABLE IF EXISTS `survey_options`;
CREATE TABLE `survey_options` (
  `id` int NOT NULL AUTO_INCREMENT,
  `question_id` int NOT NULL,
  `content` varchar(500) NOT NULL,
  `value` varchar(255) DEFAULT NULL,
  `is_correct` tinyint(1) DEFAULT '0',
  `score` float DEFAULT '0',
  `order_index` int DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_survey_options_question` (`question_id`),
  CONSTRAINT `fk_survey_options_question` FOREIGN KEY (`question_id`) REFERENCES `survey_questions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ======================================================================
-- LEVEL 3: CHILDREN OF LEVEL 2 ENTITIES (5 TABLES)
-- ======================================================================

-- 29. Table: questions
DROP TABLE IF EXISTS `questions`;
CREATE TABLE `questions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `quiz_id` int NOT NULL,
  `topic_id` int NOT NULL,
  `content` text NOT NULL,
  `options` json NOT NULL,
  `correct_option` int NOT NULL,
  `explanation` text DEFAULT NULL,
  `difficulty` enum('easy','medium','hard') DEFAULT 'medium',
  `order_index` int DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_questions_quiz` (`quiz_id`),
  KEY `idx_questions_topic` (`topic_id`),
  CONSTRAINT `fk_questions_quiz` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_questions_topic` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 30. Table: quiz_results
DROP TABLE IF EXISTS `quiz_results`;
CREATE TABLE `quiz_results` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `quiz_id` int NOT NULL,
  `score` float NOT NULL DEFAULT '0',
  `total_questions` int NOT NULL,
  `correct_answers` int DEFAULT '0',
  `answers` json DEFAULT NULL,
  `time_spent_seconds` int DEFAULT '0',
  `is_passed` tinyint(1) DEFAULT '0',
  `taken_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_quiz_results_user` (`user_id`),
  KEY `idx_quiz_results_quiz` (`quiz_id`),
  CONSTRAINT `fk_quiz_results_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_quiz_results_quiz` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 31. Table: flashcard_logs
DROP TABLE IF EXISTS `flashcard_logs`;
CREATE TABLE `flashcard_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `flashcard_id` int NOT NULL,
  `result` enum('correct','incorrect','skipped') NOT NULL,
  `response_time_ms` int DEFAULT '0',
  `answered_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_flashcard_logs_user` (`user_id`),
  KEY `idx_flashcard_logs_flashcard` (`flashcard_id`),
  CONSTRAINT `fk_flashcard_logs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_flashcard_logs_flashcard` FOREIGN KEY (`flashcard_id`) REFERENCES `flashcards` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 32. Table: comment_helpful_votes
DROP TABLE IF EXISTS `comment_helpful_votes`;
CREATE TABLE `comment_helpful_votes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `comment_id` int NOT NULL,
  `user_id` int NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_comment_helpful_vote` (`comment_id`,`user_id`),
  KEY `idx_comment_votes_comment` (`comment_id`),
  KEY `idx_comment_votes_user` (`user_id`),
  CONSTRAINT `fk_comment_votes_comment` FOREIGN KEY (`comment_id`) REFERENCES `forum_comments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comment_votes_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 33. Table: survey_answers
DROP TABLE IF EXISTS `survey_answers`;
CREATE TABLE `survey_answers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `attempt_id` int NOT NULL,
  `question_id` int NOT NULL,
  `option_id` int DEFAULT NULL,
  `text_value` text DEFAULT NULL,
  `score` float DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_survey_answers_attempt` (`attempt_id`),
  KEY `idx_survey_answers_question` (`question_id`),
  KEY `idx_survey_answers_option` (`option_id`),
  CONSTRAINT `fk_survey_answers_attempt` FOREIGN KEY (`attempt_id`) REFERENCES `survey_attempts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_survey_answers_question` FOREIGN KEY (`question_id`) REFERENCES `survey_questions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_survey_answers_option` FOREIGN KEY (`option_id`) REFERENCES `survey_options` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
