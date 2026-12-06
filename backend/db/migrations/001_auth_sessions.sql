-- Apply after db/schema.sql. Session tokens are stored only as SHA-256 hashes.
CREATE TABLE IF NOT EXISTS `auth_sessions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT NOT NULL,
  `token_hash` BINARY(32) NOT NULL UNIQUE,
  `created_at` DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  `expires_at` DATETIME NOT NULL,
  `revoked_at` DATETIME NULL DEFAULT NULL,
  KEY `idx_auth_sessions_user` (`user_id`, `expires_at`),
  CONSTRAINT `fk_auth_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB;
