-- BananaQuest Pro — MySQL 8.0 Schema
CREATE DATABASE IF NOT EXISTS bananaquest_pro
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE bananaquest_pro;

-- Users Table
Create Table users (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username        VARCHAR(16) NOT NULL UNIQUE,
    password_hash   VARCHAR (255) NOT NULL,   --bcrypt via password_hash()
    best_score      INT UNSIGNED NOT NULL DEFAULT 0,
    total_matches   INT UNSIGNED NOT NULL DEFAULT 0,
    total_correct   INT UNSIGNED NOT NULL DEFAULT 0,
    total_attempts  INT UNSIGNED NOT NULL DEFAULT 0,
    total_pointa    INT UNSIGNED NOT NULL DEFAULT 0,
    best_streak     INT UNSIGNED NOT NULL DEFAULT 0,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login_at   TIMESTAMP NULL,
    last_ip         VARCHAR(45) NULL,  -- supports IPv6
    failed_logins   TINYINT UNSIGNED NOT NULL DEFAULT 0,
    locked_until    TIMESTAMP NULL,

    INDEX idx_username (username),
    INDEX idx_best_score (best_score DESC)
) ENGINE=InnoDB;

-- MATCHES TABLE

CREATE TABLE matches (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id             INT UNSIGNED NOT NULL,
    score               INT UNSIGNED NOT NULL DEFAULT 0,
    correct_count       INT UNSIGNED NOT NULL DEFAULT 0,
    wrong_count         INT UNSIGNED NOT NULL DEFAULT 0,
    accuracy            TINYINT UNSIGNED NOT NULL DEFAULT 0,
    duration_sec        SMALLINT UNSIGNED NOT NULL DEFAULT 60,
    played_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_matches (user_id, played_at DESC)
) Engine=InnoDB;

-- ACHIEVEMENTS (catalogue)

CREATE TABLE achievements (
    id                      VARCHAR(32) PRIMARY KEY,
    title                   VARCHAR(64) NOT NULL,
    description             VARCHAR(255) NOT NULL,
    icon                    VARCHAR(8) NOT NULL
) ENGINE=InnoDB;

INSERT INTO achievements VALUES 
    ('ach-1', 'first Banana',    'Get 1 correct answer',     '🍌'),
    ('ach-2', 'Streak Master',   'Get 3 in a row',           '🔥'),
    ('ach-3', 'High Score',      'Reach 50 points',          '🏆'),
    ('ach-4', 'Brain Master',    'Get 10 correct answer',    '🧠');

-- USER_ACHIEVEMENTS (many-to-many)


CREATE TABLE user_achievements (
    user_id INT UNSIGNED NOT NULL,
    achievement_id VARCHAR(32) NOT NULL,
    unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, achievement_id),

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (achievement_id)
        REFERENCES achievements(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;
    

-- SESSIONS (server-side session store)

CREATE TABLE sessions(
    token           CHAR(64) PRIMARY KEY,  -- sha256 of random bytes
    user_id         INT UNSIGNED NOT NULL,
    ip_address      VARCHAR(45) NOT NULL,
    user_agent      VARCHAR(255) NULL,
    created_at      TIMESTAMP DEFAULT CURRENT CURRENT_TIMESTAMP,
    expires_at      TIMESTAMP NOT NULL,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_expires (expires_at) 
) ENGINE=InnoDB;


-- USER SETTINGS

CREATE TABLE user_settings (
    user_id          INT UNSIGNED PRIMARY KEY,
    sound_enabled    BOOLEAN NOT NULL DEFAULT TRUE;
    difficulty       ENUM('easy', 'normal', 'hard') NOT NULL DEFAULT 'normal',
    duration_sec     SMALLINT UNSIGNED NOT NULL DEFAULT 60,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnDB;