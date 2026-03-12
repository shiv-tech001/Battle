CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password      VARCHAR(255) NOT NULL,
  rating        INTEGER DEFAULT 1000,
  coins         INTEGER DEFAULT 500,
  total_matches INTEGER DEFAULT 0,
  wins          INTEGER DEFAULT 0,
  losses        INTEGER DEFAULT 0,
  created_at    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE problems (
  id                 SERIAL PRIMARY KEY,
  title              VARCHAR(255) NOT NULL,
  description        TEXT NOT NULL,
  difficulty         VARCHAR(10) CHECK (difficulty IN ('easy','medium','hard')),
  topic              VARCHAR(100),
  input_format       TEXT,
  output_format      TEXT,
  sample_input       TEXT,
  sample_output      TEXT,
  hidden_test_cases  JSONB DEFAULT '[]',
  constraints        TEXT,
  created_at         TIMESTAMP DEFAULT NOW()
);

CREATE TABLE matches (
  id                 VARCHAR(10) PRIMARY KEY,
  player1_id         INTEGER REFERENCES users(id),
  player2_id         INTEGER REFERENCES users(id),
  problem_id         INTEGER REFERENCES problems(id),
  difficulty         VARCHAR(10),
  entry_coins        INTEGER NOT NULL,
  status             VARCHAR(20) DEFAULT 'waiting'
                     CHECK (status IN ('waiting','active','completed')),
  winner_id          INTEGER REFERENCES users(id),
  start_time         TIMESTAMP,
  end_time           TIMESTAMP,
  player1_warnings   INTEGER DEFAULT 0,
  player2_warnings   INTEGER DEFAULT 0,
  player1_submitted  BOOLEAN DEFAULT FALSE,
  player2_submitted  BOOLEAN DEFAULT FALSE,
  created_at         TIMESTAMP DEFAULT NOW()
);

CREATE TABLE submissions (
  id                SERIAL PRIMARY KEY,
  match_id          VARCHAR(10) REFERENCES matches(id),
  user_id           INTEGER REFERENCES users(id),
  problem_id        INTEGER REFERENCES problems(id),
  code              TEXT NOT NULL,
  language          VARCHAR(20),
  result            VARCHAR(30) CHECK (result IN
                    ('accepted','wrong_answer',
                     'time_limit_exceeded','runtime_error','pending')),
  test_cases_passed INTEGER DEFAULT 0,
  total_test_cases  INTEGER DEFAULT 0,
  execution_time    FLOAT,
  submitted_at      TIMESTAMP DEFAULT NOW()
);

CREATE TABLE warnings (
  id            SERIAL PRIMARY KEY,
  match_id      VARCHAR(10) REFERENCES matches(id),
  user_id       INTEGER REFERENCES users(id),
  warning_type  VARCHAR(30) CHECK (warning_type IN
                ('tab_switch','paste_attempt',
                 'window_blur','devtools_attempt')),
  warning_number INTEGER,
  created_at    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE queue_log (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id),
  difficulty  VARCHAR(10),
  entry_coins INTEGER,
  status      VARCHAR(20) DEFAULT 'waiting',
  joined_at   TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_matches_player1 ON matches(player1_id);
CREATE INDEX idx_matches_player2 ON matches(player2_id);
CREATE INDEX idx_matches_status  ON matches(status);
CREATE INDEX idx_submissions_match ON submissions(match_id);
CREATE INDEX idx_submissions_user  ON submissions(user_id);
