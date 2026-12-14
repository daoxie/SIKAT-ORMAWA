-- SIKAT ORMAWA | Issue #31 | Draft v0.4
-- Acuan utama: judul issue GitHub Projects FR-01–FR-21 (screenshot pengguna).
-- MySQL 8.0.16+ / InnoDB / utf8mb4. Jalankan pada database KOSONG saja.
-- Bukan migration dari v0.3. Jangan import di database produksi atau yang sudah berisi tabel.
-- Aturan backend: lihat DATABASE_REQUIREMENTS.md. Semua waktu UTC; UI tampilkan WIB.
-- Detail tiket, biaya, peserta eksternal dan sertifikat adalah asumsi rancangan sementara.

CREATE DATABASE IF NOT EXISTS `sikat_ormawa`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `sikat_ormawa`;
SET time_zone = '+00:00';

-- users
CREATE TABLE `users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NULL DEFAULT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT true,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- roles
CREATE TABLE `roles` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE,
  `description` TEXT NULL
) ENGINE=InnoDB;

-- organizations
CREATE TABLE `organizations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `abbreviation` VARCHAR(50) NULL DEFAULT NULL,
  `type` VARCHAR(30) NOT NULL,
  `description` TEXT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT true,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `ck_organizations_type` CHECK (type IN ('BEM','SEMA','HIMPUNAN','UKM'))
) ENGINE=InnoDB;

-- study_programs
CREATE TABLE `study_programs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- user_roles
CREATE TABLE `user_roles` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT NOT NULL,
  `role_id` BIGINT NOT NULL,
  `organization_id` BIGINT NULL DEFAULT NULL,
  `assigned_by` BIGINT NULL DEFAULT NULL,
  `assigned_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `revoked_at` TIMESTAMP NULL DEFAULT NULL,
  `active_scope` BIGINT GENERATED ALWAYS AS (CASE WHEN revoked_at IS NULL THEN COALESCE(organization_id, 0) ELSE NULL END) STORED,
  KEY `idx_user_roles_1` (`user_id`, `role_id`, `organization_id`),
  UNIQUE KEY `uq_user_roles_active` (`user_id`, `role_id`, `active_scope`),
  CONSTRAINT `fk_user_roles_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_user_roles_role_id` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `fk_user_roles_organization_id` FOREIGN KEY (`organization_id`) REFERENCES `organizations` (`id`),
  CONSTRAINT `fk_user_roles_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`),
  CONSTRAINT `ck_user_roles_revoked_date` CHECK (revoked_at IS NULL OR revoked_at >= assigned_at)
) ENGINE=InnoDB;

-- students
CREATE TABLE `students` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT NULL DEFAULT NULL UNIQUE,
  `campus_email` VARCHAR(255) NOT NULL UNIQUE,
  `study_program_id` BIGINT NOT NULL,
  `enrollment_year` SMALLINT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_students_1` (`study_program_id`, `enrollment_year`),
  CONSTRAINT `fk_students_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_students_study_program_id` FOREIGN KEY (`study_program_id`) REFERENCES `study_programs` (`id`)
) ENGINE=InnoDB;

-- event_categories
CREATE TABLE `event_categories` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `description` TEXT NULL
) ENGINE=InnoDB;

INSERT INTO `event_categories` (`name`, `description`) VALUES
  ('Seminar', 'Seminar, diskusi, dan kegiatan edukasi'),
  ('Workshop', 'Lokakarya dan pelatihan praktik'),
  ('Kompetisi', 'Lomba dan kompetisi mahasiswa'),
  ('Pengabdian Masyarakat', 'Kegiatan pengabdian kepada masyarakat'),
  ('Olahraga', 'Kegiatan olahraga dan kebugaran'),
  ('Seni & Musik', 'Kegiatan seni, budaya, dan musik'),
  ('Pelatihan', 'Pelatihan keterampilan dan kepemimpinan')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- events
CREATE TABLE `events` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `organization_id` BIGINT NOT NULL,
  `created_by` BIGINT NOT NULL,
  `category_id` BIGINT NULL DEFAULT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `location` VARCHAR(255) NOT NULL,
  `facilities` TEXT NULL,
  `contact_name` VARCHAR(150) NULL,
  `contact_phone` VARCHAR(40) NULL,
  `contact_email` VARCHAR(255) NULL,
  `start_at` TIMESTAMP NOT NULL,
  `end_at` TIMESTAMP NOT NULL,
  `quota` INT NOT NULL,
  `registration_start` TIMESTAMP NULL DEFAULT NULL,
  `registration_end` TIMESTAMP NULL DEFAULT NULL,
  `allow_external` BOOLEAN NOT NULL DEFAULT false,
  `attendance_mode` VARCHAR(20) NOT NULL DEFAULT 'per_session',
  `requirements` TEXT NULL,
  `approval_status` VARCHAR(30) NOT NULL DEFAULT 'draft',
  `published_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_events_1` (`organization_id`, `approval_status`),
  KEY `idx_events_2` (`start_at`),
  KEY `idx_events_3` (`approval_status`, `published_at`),
  KEY `idx_events_category` (`category_id`),
  CONSTRAINT `fk_events_category_id` FOREIGN KEY (`category_id`) REFERENCES `event_categories` (`id`),
  CONSTRAINT `ck_events_registration_dates` CHECK (registration_start IS NULL OR registration_end IS NULL OR registration_end > registration_start),
  CONSTRAINT `ck_events_attendance_mode` CHECK (attendance_mode IN ('once','per_session')),
  CONSTRAINT `fk_events_organization_id` FOREIGN KEY (`organization_id`) REFERENCES `organizations` (`id`),
  CONSTRAINT `fk_events_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `ck_events_quota` CHECK (quota > 0),
  CONSTRAINT `ck_events_dates` CHECK (end_at > start_at),
  CONSTRAINT `ck_events_status` CHECK (approval_status IN ('draft','submitted','revision','approved','rejected')),
  CONSTRAINT `ck_events_publication` CHECK (published_at IS NULL OR approval_status = 'approved')
) ENGINE=InnoDB;

-- event_documents
CREATE TABLE `event_documents` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `event_id` BIGINT NOT NULL,
  `uploaded_by` BIGINT NOT NULL,
  `document_type` VARCHAR(30) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(500) NOT NULL,
  `version` INT NOT NULL DEFAULT 1,
  `uploaded_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_event_documents_1` (`event_id`, `document_type`, `version`),
  CONSTRAINT `fk_event_documents_event_id` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`),
  CONSTRAINT `fk_event_documents_uploaded_by` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`),
  CONSTRAINT `ck_event_documents_version` CHECK (version >= 1),
  CONSTRAINT `ck_event_documents_type` CHECK (document_type IN ('proposal','kak'))
) ENGINE=InnoDB;

-- event_approvals
CREATE TABLE `event_approvals` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `event_id` BIGINT NOT NULL,
  `reviewer_id` BIGINT NOT NULL,
  `status` VARCHAR(30) NOT NULL,
  `notes` TEXT NULL,
  `reviewed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_event_approvals_1` (`event_id`, `reviewed_at`),
  CONSTRAINT `fk_event_approvals_event_id` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`),
  CONSTRAINT `fk_event_approvals_reviewer_id` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`id`),
  CONSTRAINT `ck_event_approvals_status` CHECK (status IN ('approved','revision','rejected')),
  CONSTRAINT `ck_event_approvals_notes` CHECK (status = 'approved' OR (notes IS NOT NULL AND CHAR_LENGTH(TRIM(notes)) > 0))
) ENGINE=InnoDB;

-- event_targets
CREATE TABLE `event_targets` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `event_id` BIGINT NOT NULL,
  `target_type` VARCHAR(30) NOT NULL,
  `study_program_id` BIGINT NULL DEFAULT NULL,
  `enrollment_year` SMALLINT NULL DEFAULT NULL,
  CONSTRAINT `fk_event_targets_event_id` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`),
  CONSTRAINT `fk_event_targets_study_program_id` FOREIGN KEY (`study_program_id`) REFERENCES `study_programs` (`id`),
  CONSTRAINT `ck_event_targets_type` CHECK (target_type IN ('all','restricted')),
  CONSTRAINT `ck_event_targets_conditions` CHECK ((target_type = 'all' AND study_program_id IS NULL AND enrollment_year IS NULL) OR (target_type = 'restricted' AND (study_program_id IS NOT NULL OR enrollment_year IS NOT NULL)))
) ENGINE=InnoDB;

-- external_participants
CREATE TABLE `external_participants` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `institution` VARCHAR(150) NULL DEFAULT NULL,
  `phone` VARCHAR(30) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ticket_types
CREATE TABLE `ticket_types` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `event_id` BIGINT NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `price` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `quota` INT NULL DEFAULT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT true,
  UNIQUE KEY `uq_ticket_types_name` (`event_id`, `name`),
  CONSTRAINT `fk_ticket_types_event_id` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`),
  CONSTRAINT `ck_ticket_types_price` CHECK (price >= 0),
  CONSTRAINT `ck_ticket_types_quota` CHECK (quota IS NULL OR quota > 0)
) ENGINE=InnoDB;

-- registrations
CREATE TABLE `registrations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `event_id` BIGINT NOT NULL,
  `student_id` BIGINT NULL DEFAULT NULL,
  `external_participant_id` BIGINT NULL DEFAULT NULL,
  `ticket_type_id` BIGINT NOT NULL,
  `ticket_code` VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NULL DEFAULT NULL UNIQUE,
  `qr_token` VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL DEFAULT NULL UNIQUE,
  `price_snapshot` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `status` VARCHAR(30) NOT NULL DEFAULT 'pending',
  `external_verified_by` BIGINT NULL DEFAULT NULL,
  `external_verified_at` TIMESTAMP NULL DEFAULT NULL,
  `registered_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_registrations_student` (`event_id`, `student_id`),
  UNIQUE KEY `uq_registrations_external` (`event_id`, `external_participant_id`),
  CONSTRAINT `fk_registrations_event_id` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`),
  CONSTRAINT `fk_registrations_student_id` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`),
  CONSTRAINT `fk_registrations_external_id` FOREIGN KEY (`external_participant_id`) REFERENCES `external_participants` (`id`),
  CONSTRAINT `fk_registrations_ticket_type_id` FOREIGN KEY (`ticket_type_id`) REFERENCES `ticket_types` (`id`),
  CONSTRAINT `fk_registrations_verified_by` FOREIGN KEY (`external_verified_by`) REFERENCES `users` (`id`),
  CONSTRAINT `ck_registrations_participant` CHECK ((student_id IS NOT NULL AND external_participant_id IS NULL) OR (student_id IS NULL AND external_participant_id IS NOT NULL)),
  CONSTRAINT `ck_registrations_price` CHECK (price_snapshot >= 0),
  CONSTRAINT `ck_registrations_status` CHECK (status IN ('pending','registered','rejected','cancelled')),
  CONSTRAINT `ck_registrations_verified` CHECK ((external_verified_by IS NULL AND external_verified_at IS NULL) OR (external_participant_id IS NOT NULL AND external_verified_by IS NOT NULL AND external_verified_at IS NOT NULL)),
  CONSTRAINT `ck_registrations_issued_ticket` CHECK ((ticket_code IS NULL AND qr_token IS NULL) OR (ticket_code IS NOT NULL AND qr_token IS NOT NULL)),
  CONSTRAINT `ck_registrations_confirmed` CHECK (status <> 'registered' OR (ticket_code IS NOT NULL AND qr_token IS NOT NULL AND (student_id IS NOT NULL OR external_verified_by IS NOT NULL)))
) ENGINE=InnoDB;

-- payments
CREATE TABLE `payments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `registration_id` BIGINT NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `proof_path` VARCHAR(500) NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
  `submitted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `verified_by` BIGINT NULL DEFAULT NULL,
  `verified_at` TIMESTAMP NULL DEFAULT NULL,
  `notes` TEXT NULL,
  `confirmed_scope` BIGINT GENERATED ALWAYS AS (CASE WHEN status = 'confirmed' THEN registration_id ELSE NULL END) STORED,
  UNIQUE KEY `uq_payments_confirmed` (`confirmed_scope`),
  CONSTRAINT `fk_payments_registration_id` FOREIGN KEY (`registration_id`) REFERENCES `registrations` (`id`),
  CONSTRAINT `fk_payments_verified_by` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`),
  CONSTRAINT `ck_payments_amount` CHECK (amount > 0),
  CONSTRAINT `ck_payments_status` CHECK (status IN ('pending','confirmed','rejected')),
  CONSTRAINT `ck_payments_review` CHECK ((status = 'pending' AND verified_by IS NULL AND verified_at IS NULL) OR (status IN ('confirmed','rejected') AND verified_by IS NOT NULL AND verified_at IS NOT NULL))
) ENGINE=InnoDB;

-- event_sessions
CREATE TABLE `event_sessions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `event_id` BIGINT NOT NULL,
  `session_name` VARCHAR(150) NOT NULL,
  `start_at` TIMESTAMP NOT NULL,
  `end_at` TIMESTAMP NOT NULL,
  `qr_token` VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL DEFAULT NULL UNIQUE,
  `requires_attendance` BOOLEAN NOT NULL DEFAULT true,
  `attendance_status` VARCHAR(20) NOT NULL DEFAULT 'pending',
  `opened_at` TIMESTAMP NULL DEFAULT NULL,
  `closed_at` TIMESTAMP NULL DEFAULT NULL,
  KEY `idx_event_sessions_1` (`event_id`),
  CONSTRAINT `fk_event_sessions_event_id` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`),
  CONSTRAINT `ck_event_sessions_dates` CHECK (end_at > start_at),
  CONSTRAINT `ck_event_sessions_status` CHECK (attendance_status IN ('pending','open','closed')),
  CONSTRAINT `ck_event_sessions_attendance_window` CHECK ((attendance_status = 'pending' AND opened_at IS NULL AND closed_at IS NULL) OR (attendance_status = 'open' AND opened_at IS NOT NULL AND closed_at IS NULL AND qr_token IS NOT NULL) OR (attendance_status = 'closed' AND opened_at IS NOT NULL AND closed_at IS NOT NULL AND closed_at >= opened_at))
) ENGINE=InnoDB;

-- attendances
CREATE TABLE `attendances` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `registration_id` BIGINT NOT NULL,
  `session_id` BIGINT NOT NULL,
  `attended_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_attendances_1` (`registration_id`, `session_id`),
  CONSTRAINT `fk_attendances_registration_id` FOREIGN KEY (`registration_id`) REFERENCES `registrations` (`id`),
  CONSTRAINT `fk_attendances_session_id` FOREIGN KEY (`session_id`) REFERENCES `event_sessions` (`id`)
) ENGINE=InnoDB;

-- certificates
CREATE TABLE `certificates` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `registration_id` BIGINT NOT NULL UNIQUE,
  `certificate_number` VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  `file_path` VARCHAR(500) NOT NULL,
  `uploaded_by` BIGINT NULL DEFAULT NULL,
  `source` VARCHAR(20) NOT NULL DEFAULT 'manual',
  `issued_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_certificates_uploaded_by` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`),
  CONSTRAINT `ck_certificates_source` CHECK ((source = 'manual' AND uploaded_by IS NOT NULL) OR source = 'automatic'),
  CONSTRAINT `fk_certificates_registration_id` FOREIGN KEY (`registration_id`) REFERENCES `registrations` (`id`)
) ENGINE=InnoDB;

-- activity_logs
CREATE TABLE `activity_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` BIGINT NOT NULL,
  `old_value` JSON NULL,
  `new_value` JSON NULL,
  `reason` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_activity_logs_1` (`entity_type`, `entity_id`, `created_at`),
  CONSTRAINT `fk_activity_logs_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `ck_activity_logs_reason` CHECK (CHAR_LENGTH(TRIM(reason)) > 0)
) ENGINE=InnoDB;

-- notifications
CREATE TABLE `notifications` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT NOT NULL,
  `event_id` BIGINT NULL DEFAULT NULL,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `read_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_notifications_1` (`user_id`, `read_at`),
  CONSTRAINT `fk_notifications_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_notifications_event_id` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`)
) ENGINE=InnoDB;

-- Seed the four roles (synthetic master data only; no real user accounts).
INSERT INTO `roles` (`name`, `description`) VALUES
  ('super_admin', 'Pengelola sistem'),
  ('pic_ormawa', 'Penanggung jawab organisasi'),
  ('admin_ormawa', 'Pengelola kegiatan organisasi'),
  ('mahasiswa', 'Peserta kegiatan');

-- Quick structure checks (read-only).
SELECT COUNT(*) AS total_tables
FROM information_schema.tables
WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE';
SELECT COUNT(*) AS total_foreign_keys
FROM information_schema.referential_constraints
WHERE constraint_schema = DATABASE();
SELECT id, name FROM roles ORDER BY id;
