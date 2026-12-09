-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3307
-- Generation Time: Dec 04, 2026 at 09:01 AM
-- Server version: 10.11.16-MariaDB
-- PHP Version: 8.3.36

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `bananaquest_pro`
--

-- --------------------------------------------------------

--
-- Table structure for table `achievements`
--

CREATE TABLE `achievements` (
  `id` varchar(32) NOT NULL,
  `title` varchar(64) NOT NULL,
  `description` varchar(255) NOT NULL,
  `icon` varchar(8) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `achievements`
--

INSERT INTO `achievements` (`id`, `title`, `description`, `icon`) VALUES
('ach-1', 'First Banana', 'Get 1 correct answer', '🍌'),
('ach-2', 'Streak Master', 'Get 3 in a row', '🔥'),
('ach-3', 'High Scorer', 'Reach 50 points', '🏆'),
('ach-4', 'Brain Master', 'Get 10 correct answers', '🧠');

-- --------------------------------------------------------

--
-- Table structure for table `matches`
--

CREATE TABLE `matches` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `score` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `correct_count` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `wrong_count` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `accuracy` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `duration_sec` smallint(5) UNSIGNED NOT NULL DEFAULT 60,
  `played_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `matches`
--

INSERT INTO `matches` (`id`, `user_id`, `score`, `correct_count`, `wrong_count`, `accuracy`, `duration_sec`, `played_at`) VALUES
(1, 1, 0, 0, 6, 0, 60, '2026-11-29 11:26:27'),
(2, 2, 20, 2, 4, 33, 60, '2026-12-03 07:32:39'),
(3, 1, 20, 2, 1, 67, 60, '2026-12-04 03:27:30'),
(4, 1, 30, 3, 1, 75, 60, '2026-12-04 03:28:32'),
(5, 1, 50, 5, 2, 71, 60, '2026-12-04 03:38:10'),
(6, 3, 0, 0, 1, 0, 60, '2026-12-04 06:41:48'),
(7, 3, 10, 1, 1, 50, 60, '2026-12-04 06:45:27'),
(8, 3, 30, 3, 1, 75, 60, '2026-12-04 06:46:29'),
(9, 3, 10, 1, 0, 100, 60, '2026-12-04 06:53:18'),
(10, 3, 10, 1, 0, 100, 60, '2026-12-04 07:03:33'),
(11, 3, 30, 3, 1, 75, 60, '2026-12-04 07:10:01');

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `token` char(64) NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `ip_address` varchar(45) NOT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `expires_at` timestamp NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `username` varchar(16) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `best_score` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `total_matches` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `total_correct` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `total_attempts` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `total_points` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `best_streak` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `last_login_at` timestamp NULL DEFAULT NULL,
  `last_ip` varchar(45) DEFAULT NULL,
  `failed_logins` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `password_hash`, `best_score`, `total_matches`, `total_correct`, `total_attempts`, `total_points`, `best_streak`, `created_at`, `last_login_at`, `last_ip`, `failed_logins`, `locked_until`) VALUES
(1, 'safal', '$2y$10$0pPbqf9LG8Hn8Fts1beIkuaX0vxmq6GRbBrjbrUhgh9GnQriL6WkK', 50, 4, 10, 20, 100, 4, '2026-11-28 16:07:01', NULL, NULL, 0, NULL),
(2, 'sabal', '$2y$10$FXna2LJ.5xLLr/5uftxiIeEsmjquTOZ9Zu81Ho/PHLRDZXb3LQNHK', 20, 1, 2, 6, 20, 0, '2026-12-03 07:31:19', NULL, NULL, 0, NULL),
(3, 'sujal', '$2y$10$4MModFgTEaalI.bSBIumF.K/jsskQlarMcN5b6Khx1gQe/wgB/59m', 30, 6, 9, 13, 90, 1, '2026-12-04 06:20:29', NULL, NULL, 0, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `user_achievements`
--

CREATE TABLE `user_achievements` (
  `user_id` int(10) UNSIGNED NOT NULL,
  `achievement_id` varchar(32) NOT NULL,
  `unlocked_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_achievements`
--

INSERT INTO `user_achievements` (`user_id`, `achievement_id`, `unlocked_at`) VALUES
(1, 'ach-1', '2026-12-04 03:36:11'),
(1, 'ach-2', '2026-12-04 03:38:10'),
(1, 'ach-3', '2026-12-04 03:38:10'),
(1, 'ach-4', '2026-12-04 03:38:10'),
(3, 'ach-1', '2026-12-04 06:45:27');

-- --------------------------------------------------------

--
-- Table structure for table `user_settings`
--

CREATE TABLE `user_settings` (
  `user_id` int(10) UNSIGNED NOT NULL,
  `sound_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `difficulty` enum('easy','normal','hard') NOT NULL DEFAULT 'normal',
  `duration_sec` smallint(5) UNSIGNED NOT NULL DEFAULT 60
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_settings`
--

INSERT INTO `user_settings` (`user_id`, `sound_enabled`, `difficulty`, `duration_sec`) VALUES
(3, 1, 'normal', 60);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `achievements`
--
ALTER TABLE `achievements`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `matches`
--
ALTER TABLE `matches`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user_matches` (`user_id`,`played_at` DESC);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`token`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `idx_expires` (`expires_at`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD KEY `idx_username` (`username`),
  ADD KEY `idx_best_score` (`best_score` DESC);

--
-- Indexes for table `user_achievements`
--
ALTER TABLE `user_achievements`
  ADD PRIMARY KEY (`user_id`,`achievement_id`),
  ADD KEY `achievement_id` (`achievement_id`);

--
-- Indexes for table `user_settings`
--
ALTER TABLE `user_settings`
  ADD PRIMARY KEY (`user_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `matches`
--
ALTER TABLE `matches`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `matches`
--
ALTER TABLE `matches`
  ADD CONSTRAINT `matches_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `sessions`
--
ALTER TABLE `sessions`
  ADD CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_achievements`
--
ALTER TABLE `user_achievements`
  ADD CONSTRAINT `user_achievements_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_achievements_ibfk_2` FOREIGN KEY (`achievement_id`) REFERENCES `achievements` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_settings`
--
ALTER TABLE `user_settings`
  ADD CONSTRAINT `user_settings_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
