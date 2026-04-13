# Схема базы данных

## athletes — Спортсмены

| Поле | Тип | PK | FK | NOT NULL | CHECK | DEFAULT | Комментарий |
|------|-----|----|----|----------|-------|---------|-------------|
| id | INTEGER | + | - | - | - | - | Уникальный идентификатор спортсмена |
| fio | VARCHAR(255) | - | - | + | - | - | ФИО полностью |
| birth_date | DATE | - | - | + | - | - | Дата рождения |
| gender | VARCHAR(1) | - | - | - | 'M', 'F' | - | Пол (М/Ж) |
| group | VARCHAR(100) | - | - | + | - | - | Спортивная группа |
| created_at | DATETIME | - | - | - | - | CURRENT_TIMESTAMP | Дата создания записи |

---

## test_sessions — Тестирования (сессии)

| Поле | Тип | PK | FK | NOT NULL | CHECK | DEFAULT | Комментарий |
|------|-----|----|----|----------|-------|---------|-------------|
| id | INTEGER | + | - | - | - | - | Уникальный идентификатор тестирования |
| athlete_id | INTEGER | - | + | + | - | - | Ссылка на спортсмена → athletes.id |
| test_date | DATE | - | - | + | - | - | Дата тестирования |
| comment | TEXT | - | - | - | - | - | Общий комментарий к тестированию |
| created_at | DATETIME | - | - | - | - | CURRENT_TIMESTAMP | Дата создания записи |

---

## dynamometry — Максимальная сила (Динамометрия)

| Поле | Тип | PK | FK | NOT NULL | CHECK | DEFAULT | Комментарий |
|------|-----|----|----|----------|-------|---------|-------------|
| id | INTEGER | + | - | - | - | - | Уникальный идентификатор теста |
| test_session_id | INTEGER | - | + | + | UNIQUE | - | Ссылка на тестирование → test_sessions.id (уникально) |
| measurements | JSON | - | - | + | - | - | Замеры: {"left": [31, 31.5, ...], "right": [30.5, 30.5, ...]} (динамическое кол-во) |
| max_value | FLOAT | - | - | - | ≥ 0 | - | Максимальное значение (расчётное) |
| avg_value | FLOAT | - | - | - | ≥ 0 | - | Среднее значение (расчётное) |
| min_value | FLOAT | - | - | - | ≥ 0 | - | Минимальное значение (расчётное) |
| left_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Статус левой руки (вводится пользователем) |
| right_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Статус правой руки (вводится пользователем) |
| overall_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Общий статус (вводится пользователем) |

---

## differentiation — Способность дифференцировать движения по усилиям

| Поле | Тип | PK | FK | NOT NULL | CHECK | DEFAULT | Комментарий |
|------|-----|----|----|----------|-------|---------|-------------|
| id | INTEGER | + | - | - | - | - | Уникальный идентификатор теста |
| test_session_id | INTEGER | - | + | + | UNIQUE | - | Ссылка на тестирование → test_sessions.id (уникально) |
| left_target_values | JSON | - | - | + | - | - | Целевые значения левой руки (массив, динамическое кол-во) |
| left_actual_values | JSON | - | - | + | - | - | Фактические значения левой руки (массив) |
| left_error | FLOAT | - | - | - | ≥ 0 | - | Средняя ошибка левой руки (расчётное, %) |
| right_target_values | JSON | - | - | + | - | - | Целевые значения правой руки (массив, динамическое кол-во) |
| right_actual_values | JSON | - | - | + | - | - | Фактические значения правой руки (массив) |
| right_error | FLOAT | - | - | - | ≥ 0 | - | Средняя ошибка правой руки (расчётное, %) |
| left_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Статус левой руки (вводится пользователем) |
| right_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Статус правой руки (вводится пользователем) |

---

## speed_strength — Скоростно-силовые качества (Выпрыгивания)

| Поле | Тип | PK | FK | NOT NULL | CHECK | DEFAULT | Комментарий |
|------|-----|----|----|----------|-------|---------|-------------|
| id | INTEGER | + | - | - | - | - | Уникальный идентификатор теста |
| test_session_id | INTEGER | - | + | + | UNIQUE | - | Ссылка на тестирование → test_sessions.id (уникально) |
| jump_with_run | JSON | - | - | + | - | - | Выпрыгивание с руками (с/р), 5 раз (см) |
| jump_without_run | JSON | - | - | + | - | - | Выпрыгивание без рук (б/р), 5 раз (см) |
| jump_static | JSON | - | - | + | - | - | Из статики, 5 раз (см) |
| diff_target_values | JSON | - | - | + | - | - | Целевые значения (массив, до 7 замеров) |
| diff_actual_values | JSON | - | - | + | - | - | Фактические значения (массив, до 7 замеров) |
| diff_error | FLOAT | - | - | - | ≥ 0 | - | Средняя ошибка дифференцирования (расчётное, %) |
| run_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Статус «С руками» (вводится пользователем) |
| norun_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Статус «Без рук» (вводится пользователем) |
| static_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Статус «Из статики» (вводится пользователем) |
| diff_movement_status | VARCHAR(20) | - | - | - | good/warning/danger | - | Статус дифференцировки (вводится пользователем) |

---

## heart_rate — Пульс (данные из PDF)

| Поле | Тип | PK | FK | NOT NULL | CHECK | DEFAULT | Комментарий |
|------|-----|----|----|----------|-------|---------|-------------|
| id | INTEGER | + | - | - | - | - | Уникальный идентификатор теста |
| athlete_id | INTEGER | - | + | + | - | - | Ссылка на спортсмена → athletes.id |
| test_date | DATE | - | - | + | - | - | Дата тестирования |
| athlete_name | VARCHAR(255) | - | - | + | - | - | Имя пациента (из PDF) |
| pdf_file | BYTEA | - | - | - | - | - | PDF-файл (двоичные данные) |
| pdf_filename | VARCHAR(255) | - | - | - | - | - | Исходное имя файла |
| measurements | JSON | - | - | + | - | - | Массив замеров: [{time, hr}, ...] |
| avg_hr | FLOAT | - | - | - | ≥ 0 | - | Средняя ЧСС |
| pano_threshold | FLOAT | - | - | - | ≥ 0 | - | Порог ПАНО (расчётный) |
| anp_threshold | FLOAT | - | - | - | ≥ 0 | - | Порог АнП (расчётный) |

---

## ER-диаграмма

```mermaid
erDiagram
    athletes ||--o{ test_sessions : "проходит тестирования"
    athletes ||--o{ heart_rate : "имеет измерения пульса"
    test_sessions ||--|o dynamometry : "имеет тест"
    test_sessions ||--|o differentiation : "имеет тест"
    test_sessions ||--|o speed_strength : "имеет тест"

    athletes {
        int id PK
        varchar fio "NOT NULL"
        date birth_date "NOT NULL"
        varchar gender "CHECK ('M','F')"
        varchar group "NOT NULL"
        datetime created_at "DEFAULT NOW()"
    }

    test_sessions {
        int id PK
        int athlete_id FK "NOT NULL"
        date test_date "NOT NULL"
        text comment
        datetime created_at "DEFAULT NOW()"
    }

    dynamometry {
        int id PK
        int test_session_id FK "NOT NULL UNIQUE"
        json measurements "NOT NULL"
        float max_value "GENERATED"
        float avg_value "GENERATED"
        float min_value "GENERATED"
        varchar left_status "USER INPUT"
        varchar right_status "USER INPUT"
        varchar overall_status "USER INPUT"
    }

    differentiation {
        int id PK
        int test_session_id FK "NOT NULL UNIQUE"
        json left_target_values "NOT NULL"
        json left_actual_values "NOT NULL"
        float left_error "GENERATED"
        json right_target_values "NOT NULL"
        json right_actual_values "NOT NULL"
        float right_error "GENERATED"
        varchar left_status "USER INPUT"
        varchar right_status "USER INPUT"
    }

    speed_strength {
        int id PK
        int test_session_id FK "NOT NULL UNIQUE"
        json jump_with_run "NOT NULL"
        json jump_without_run "NOT NULL"
        json jump_static "NOT NULL"
        json diff_target_values "NOT NULL"
        json diff_actual_values "NOT NULL"
        float diff_error "GENERATED"
        varchar run_status "USER INPUT"
        varchar norun_status "USER INPUT"
        varchar static_status "USER INPUT"
        varchar diff_movement_status "USER INPUT"
    }

    heart_rate {
        int id PK
        int athlete_id FK "NOT NULL"
        date test_date "NOT NULL"
        varchar athlete_name "NOT NULL"
        bytea pdf_file
        varchar pdf_filename
        json measurements "NOT NULL"
        float avg_hr "CHECK >= 0"
        float pano_threshold "CHECK >= 0"
        float anp_threshold "CHECK >= 0"
    }
```

---

## Описание ограничений целостности

| Тип ограничения | Таблица | Поле | Описание |
|-----------------|---------|------|----------|
| **Primary Key** | Все таблицы | id | Уникальная идентификация каждой записи |
| **Foreign Key** | test_sessions | athlete_id | Ссылка на `athletes.id`, каскадное удаление (`ON DELETE CASCADE`) |
| **Foreign Key** | heart_rate | athlete_id | Ссылка на `athletes.id`, каскадное удаление (`ON DELETE CASCADE`) |
| **Foreign Key + UNIQUE** | dynamometry | test_session_id | Ссылка на `test_sessions.id`, связь 1:1 |
| **Foreign Key + UNIQUE** | differentiation | test_session_id | Ссылка на `test_sessions.id`, связь 1:1 |
| **Foreign Key + UNIQUE** | speed_strength | test_session_id | Ссылка на `test_sessions.id`, связь 1:1 |
| **NOT NULL** | Все таблицы | fio, birth_date, group, test_date, athlete_name, jump_*, diff_target_values, diff_actual_values, measurements, left_target_values, left_actual_values, right_target_values, right_actual_values | Обязательные поля, не могут быть пустыми |
| **CHECK** | athletes | gender | Допустимые значения: 'M' или 'F' |
| **CHECK** | dynamometry | max/avg/min_value | Значения ≥ 0 (физически невозможны отрицательные) |
| **CHECK** | dynamometry | left_status, right_status, overall_status | Допустимые значения: 'good', 'warning', 'danger' |
| **CHECK** | differentiation | left_error, right_error | Значения ≥ 0 |
| **CHECK** | differentiation | left_status, right_status | Допустимые значения: 'good', 'warning', 'danger' |
| **GENERATED** | differentiation | left_error, right_error | Расчётные поля: error = (1/n) × Σ(\|actual_i - target_i\| / target_i × 100) |
| **CHECK** | speed_strength | diff_error | Значение ≥ 0 (ошибка в процентах) |
| **CHECK** | speed_strength | run_status, norun_status, static_status, diff_movement_status | Допустимые значения: 'good', 'warning', 'danger' |
| **GENERATED** | speed_strength | diff_error | Расчётное поле: error = (1/n) × Σ(\|actual_i - target_i\| / target_i × 100) |
| **CHECK** | heart_rate | avg_hr, pano_threshold, anp_threshold | Значения ≥ 0 (ЧСС не может быть отрицательной) |
| **DEFAULT** | athletes, test_sessions | created_at | Автоматическая установка текущей даты/времени |
| **GENERATED** | dynamometry | max_value, avg_value, min_value | Вычисляемые поля на основе замеров |
| **NULLABLE** | test_sessions | comment | Необязательное поле для комментариев к тестированию |
| **NULLABLE** | heart_rate | pdf_file, pdf_filename | PDF-файл и имя файла необязательны (могут быть загружены позже) |

---

## Кардинальность связей

| Связь | Тип | Описание |
|-------|-----|----------|
| athletes → test_sessions | 1:М | Один спортсмен может проходить множество тестирований |
| athletes → heart_rate | 1:М | Один спортсмен может иметь множество измерений пульса |
| test_sessions → dynamometry | 1:1 | Одно тестирование имеет не более одной динамометрии |
| test_sessions → differentiation | 1:1 | Одно тестирование имеет не более одного теста на дифференцирование |
| test_sessions → speed_strength | 1:1 | Одно тестирование имеет не более одного теста на скоростно-силовые качества |
