CREATE TABLE games (
  id         INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED     NOT NULL,
  appid      INT UNSIGNED     NOT NULL,
  name       VARCHAR(255)     NOT NULL,
  cover_url  VARCHAR(512)     NOT NULL,
  status     ENUM('completed', 'playing', 'planned') NOT NULL,
  rating     TINYINT UNSIGNED NULL,
  note       VARCHAR(500)     NULL,
  added_at   TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- A game can be on a user's list only once.
  UNIQUE KEY uq_games_user_appid (user_id, appid),
  CONSTRAINT fk_games_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT chk_games_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 10)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
