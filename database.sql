-- MyRP Starter Kit: the full schema of the samp_db database.
-- phpMyAdmin -> SQL tab -> paste everything -> Go.
-- It can be run again: existing data is kept.
CREATE DATABASE IF NOT EXISTS `samp_db` DEFAULT CHARACTER SET utf8mb4;
USE `samp_db`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(24) NOT NULL,
  `password` varchar(65) NOT NULL,
  `money` int(11) NOT NULL DEFAULT 0,
  `skin` int(11) NOT NULL DEFAULT 0,
  `admin` int(11) NOT NULL DEFAULT 0,
  `donate` int(11) NOT NULL DEFAULT 0,
  `faction_id` int(11) NOT NULL DEFAULT 0,
  `faction_rank` int(11) NOT NULL DEFAULT 0,
  `salt` varchar(16) NOT NULL DEFAULT '',
  `job_done` int(11) NOT NULL DEFAULT 0,
  `job_earned` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- For an older table without these columns (MariaDB / XAMPP syntax).
ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `donate` int(11) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `faction_id` int(11) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `faction_rank` int(11) NOT NULL DEFAULT 0,
  -- An empty salt marks an old MD5 password. The game mode replaces it with SHA-256 at the next login.
  ADD COLUMN IF NOT EXISTS `salt` varchar(16) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS `job_done` int(11) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `job_earned` int(11) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS `player_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(24) NOT NULL,
  `item_id` int(11) NOT NULL,
  `amount` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_item` (`username`,`item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `factions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(32) NOT NULL,
  `type` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO `factions` (`id`,`name`,`type`) VALUES
(1,'LSPD',1),(2,'Mafia',2),(3,'EMS',3);

CREATE TABLE IF NOT EXISTS `bans` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(24) NOT NULL,
  `reason` varchar(128) NOT NULL,
  `admin` varchar(24) NOT NULL,
  `time` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- What the admins did, shown by /alog
CREATE TABLE IF NOT EXISTS `admin_log` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `admin` varchar(24) NOT NULL,
  `action` varchar(16) NOT NULL,
  `target` varchar(24) NOT NULL,
  `details` varchar(64) NOT NULL DEFAULT '',
  `time` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `admin` (`admin`),
  KEY `target` (`target`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
