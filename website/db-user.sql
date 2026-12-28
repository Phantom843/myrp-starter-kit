-- The MySQL user of the site: it reads only samp_db and can change nothing but a player's password.
-- Replace CHOOSE_A_PASSWORD and write the same values to .env (DB_USER, DB_PASSWORD).
CREATE USER 'myrp_web'@'127.0.0.1' IDENTIFIED BY 'CHOOSE_A_PASSWORD';
GRANT SELECT ON `samp_db`.* TO 'myrp_web'@'127.0.0.1';
GRANT UPDATE (`password`, `salt`) ON `samp_db`.`users` TO 'myrp_web'@'127.0.0.1';
