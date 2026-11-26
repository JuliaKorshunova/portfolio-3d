\encoding UTF8
-- Курсы
CREATE TABLE IF NOT EXISTS courses (
  id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  number SMALLINT NOT NULL UNIQUE
);

-- Группы
CREATE TABLE IF NOT EXISTS groups (
  id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

-- Пользователи
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'student',
  status        TEXT NOT NULL DEFAULT 'active'
);

-- Данные студентов
CREATE TABLE IF NOT EXISTS student_data (
  id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id   INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  group_id  INTEGER REFERENCES groups(id) ON DELETE SET NULL,
  course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL
);

-- Дисциплины (без teacher_id)
CREATE TABLE IF NOT EXISTS disciplines (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE
);

-- Связь преподавателей с дисциплинами (многие-ко-многим)
CREATE TABLE IF NOT EXISTS teacher_disciplines (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  teacher_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  discipline_id INTEGER NOT NULL REFERENCES disciplines(id) ON DELETE CASCADE,
  UNIQUE (teacher_id, discipline_id)
);

-- Связь группы с дисциплинами
CREATE TABLE IF NOT EXISTS group_disciplines (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  group_id      INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  discipline_id INTEGER NOT NULL REFERENCES disciplines(id) ON DELETE CASCADE,
  UNIQUE (group_id, discipline_id)
);

-- Портфолио
CREATE TABLE IF NOT EXISTS portfolios (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  discipline_id INTEGER REFERENCES disciplines(id) ON DELETE SET NULL,
  model_path          TEXT,
  model_filename      TEXT,
  model_size          BIGINT,          -- размер модели в байтах
  preview_path        TEXT,            -- путь к превью модели
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);

-- Файлы
CREATE TABLE IF NOT EXISTS files (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  portfolio_id  INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  file_type     TEXT NOT NULL DEFAULT 'other',
  file_path     TEXT NOT NULL,
  original_name TEXT NOT NULL,
  file_size     BIGINT,                -- размер файла в байтах
  uploaded_at   TIMESTAMP DEFAULT NOW(),
  preview_path  TEXT
);

-- Токены восстановления пароля
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  used       BOOLEAN DEFAULT FALSE
);

-- ============================================
-- ИНДЕКСЫ
-- ============================================

-- Основные индексы
CREATE INDEX IF NOT EXISTS idx_portfolios_student ON portfolios(student_id);
CREATE INDEX IF NOT EXISTS idx_portfolios_discipline ON portfolios(discipline_id);
CREATE INDEX IF NOT EXISTS idx_files_portfolio ON files(portfolio_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_student_data_user ON student_data(user_id);
CREATE INDEX IF NOT EXISTS idx_student_data_group ON student_data(group_id);
CREATE INDEX IF NOT EXISTS idx_teacher_disciplines_teacher ON teacher_disciplines(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_disciplines_discipline ON teacher_disciplines(discipline_id);
CREATE INDEX IF NOT EXISTS idx_group_disciplines_group ON group_disciplines(group_id);
CREATE INDEX IF NOT EXISTS idx_group_disciplines_discipline ON group_disciplines(discipline_id);

-- Индексы для таблицы токенов (для быстрого поиска при восстановлении пароля)
CREATE INDEX IF NOT EXISTS idx_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_user ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_expires ON password_reset_tokens(expires_at);

-- ============================================
-- ТРИГГЕР ДЛЯ ОБНОВЛЕНИЯ updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_portfolios_updated_at ON portfolios;
CREATE TRIGGER trigger_portfolios_updated_at
  BEFORE UPDATE ON portfolios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- НАЧАЛЬНЫЕ ДАННЫЕ
-- ============================================

-- Курсы (1-4 курс)
INSERT INTO courses (number) VALUES (1),(2),(3),(4) ON CONFLICT (number) DO NOTHING;

-- Группы
INSERT INTO groups (name) VALUES
('22-ИТД-2'), ('22-ИТД-1'),
('23-ИТД-1'), ('23-ИТД-2'),
('24-ИСТ-4-1'), ('24-ИСТ-4-2'),
('25-ИСТ-4-1'), ('25-ИСТ-4-2'),
('М24-ИСТ-5'), ('М25-ИСТ-5')
ON CONFLICT (name) DO NOTHING;

-- Дисциплины
INSERT INTO disciplines (name) VALUES
('Визуализация объектов'),
('Моделирование архитектурных объектов'),
('Графические информационные технологии')
ON CONFLICT (name) DO NOTHING;