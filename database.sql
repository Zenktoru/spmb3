CREATE DATABASE IF NOT EXISTS `spmb3`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `spmb3`;

CREATE TABLE IF NOT EXISTS `spmb_users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `password_hash` VARCHAR(200) NOT NULL,
  `role` ENUM('admin', 'kepala_sekolah', 'siswa') NOT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `identifier` VARCHAR(40) DEFAULT NULL,
  `school_name` VARCHAR(180) DEFAULT NULL,
  `school_npsn` VARCHAR(20) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_spmb_users_email` (`email`),
  UNIQUE KEY `uq_spmb_users_role_identifier` (`role`, `identifier`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spmb_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_spmb_sessions_token_hash` (`token_hash`),
  KEY `idx_spmb_sessions_expires_at` (`expires_at`),
  CONSTRAINT `fk_spmb_sessions_user`
    FOREIGN KEY (`user_id`) REFERENCES `spmb_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spmb_applicants` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED DEFAULT NULL,
  `name` VARCHAR(150) NOT NULL,
  `nisn` VARCHAR(40) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `school_name` VARCHAR(180) NOT NULL,
  `admission_track` VARCHAR(80) NOT NULL DEFAULT 'Jalur Umum',
  `status` ENUM('pending', 'verified', 'exam', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
  `admin_score` DECIMAL(5,2) DEFAULT NULL,
  `exam_score` DECIMAL(5,2) DEFAULT NULL,
  `interview_score` DECIMAL(5,2) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_spmb_applicants_user` (`user_id`),
  UNIQUE KEY `uq_spmb_applicants_nisn` (`nisn`),
  KEY `idx_spmb_applicants_status` (`status`),
  KEY `idx_spmb_applicants_track` (`admission_track`),
  CONSTRAINT `fk_spmb_applicants_user`
    FOREIGN KEY (`user_id`) REFERENCES `spmb_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spmb_student_profiles` (
  `applicant_id` BIGINT UNSIGNED NOT NULL,
  `birth_place` VARCHAR(120) DEFAULT NULL,
  `birth_date` DATE DEFAULT NULL,
  `gender` ENUM('Laki-laki', 'Perempuan') DEFAULT NULL,
  `address` VARCHAR(255) DEFAULT NULL,
  `father_name` VARCHAR(150) DEFAULT NULL,
  `mother_name` VARCHAR(150) DEFAULT NULL,
  `parent_occupation` VARCHAR(120) DEFAULT NULL,
  `school_average` DECIMAL(5,2) DEFAULT NULL,
  `notify_email` TINYINT(1) NOT NULL DEFAULT 1,
  `notify_whatsapp` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`applicant_id`),
  CONSTRAINT `fk_spmb_student_profiles_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `spmb_applicants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spmb_applicant_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` BIGINT UNSIGNED NOT NULL,
  `document_type` VARCHAR(40) NOT NULL,
  `original_name` VARCHAR(255) NOT NULL,
  `stored_name` VARCHAR(80) NOT NULL,
  `mime_type` VARCHAR(100) NOT NULL,
  `file_size` INT UNSIGNED NOT NULL,
  `status` ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_spmb_applicant_documents_type` (`applicant_id`, `document_type`),
  KEY `idx_spmb_applicant_documents_status` (`status`),
  CONSTRAINT `fk_spmb_applicant_documents_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `spmb_applicants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spmb_payments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` BIGINT UNSIGNED NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL DEFAULT 2500000,
  `method` VARCHAR(80) DEFAULT NULL,
  `status` ENUM('pending', 'verified', 'failed') NOT NULL DEFAULT 'pending',
  `paid_at` DATETIME DEFAULT NULL,
  `verified_by` BIGINT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_spmb_payments_applicant` (`applicant_id`),
  KEY `idx_spmb_payments_status` (`status`),
  CONSTRAINT `fk_spmb_payments_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `spmb_applicants` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_spmb_payments_verifier`
    FOREIGN KEY (`verified_by`) REFERENCES `spmb_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spmb_schedules` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(180) NOT NULL,
  `schedule_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `location` VARCHAR(180) NOT NULL,
  `participants` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('scheduled', 'preparation', 'completed') NOT NULL DEFAULT 'scheduled',
  `description` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_spmb_schedules_date` (`schedule_date`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spmb_announcements` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(180) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `content` TEXT NOT NULL,
  `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
  `author_id` BIGINT UNSIGNED DEFAULT NULL,
  `published_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_spmb_announcements_status` (`status`),
  KEY `idx_spmb_announcements_created` (`created_at`),
  CONSTRAINT `fk_spmb_announcements_author`
    FOREIGN KEY (`author_id`) REFERENCES `spmb_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `spmb_settings` (
  `setting_id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `school_name` VARCHAR(180) NOT NULL DEFAULT 'SPMB Sekolah',
  `school_email` VARCHAR(254) NOT NULL DEFAULT '',
  `school_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `wave_name` VARCHAR(100) NOT NULL DEFAULT 'Gelombang I',
  `registration_start` DATE DEFAULT NULL,
  `registration_end` DATE DEFAULT NULL,
  `registration_open` TINYINT(1) NOT NULL DEFAULT 1,
  `registration_fee` DECIMAL(12,2) NOT NULL DEFAULT 2500000,
  `notify_email` TINYINT(1) NOT NULL DEFAULT 1,
  `notify_whatsapp` TINYINT(1) NOT NULL DEFAULT 1,
  `notify_announcement` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_id`)
) ENGINE=InnoDB;

INSERT IGNORE INTO `spmb_settings` (`setting_id`) VALUES (1);
