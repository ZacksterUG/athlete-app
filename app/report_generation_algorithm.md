# Алгоритм генерации отчёта

## Шаблон

Используется `report_template_v2.xlsx` (основан на `report_template_fields.xlsx`).

Структура:
- **Строки 5–9**: шапка (заголовки колонок)
- **Строка 10**: строка с плейсхолдерами данных спортсмена
- **Строки 11–13**: строки статистики с плейсхолдерами
  - стр. 11 — `ср.арифметич` (среднее)
  - стр. 12 — `стандарт. ошибка`
  - стр. 13 — `сигма` (стандартное отклонение)

Объединённые ячейки в области данных (воссоздаются для каждой строки вывода): `D:I`, `J:M`, `S:T`.

---

## Эндпоинт

`POST /api/report/generate`

Вход:
```json
{
  "users": [
    {"id": <athlete_id>, "test_id": <session_id>, "heart_rate_test_id": <heart_rate_id>},
    ...
  ]
}
```

Выход: `.xlsx` файл.

---

## Поля и источники

### 1. ФИО — `fio`
**Колонка:** B
**Источник:** `Athlete.fio`

### 2. Возраст — `age`
**Колонка:** C
**Формула:**
```
age = today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))
```

### 3. ПАНО — `pano`
**Колонка:** D
**Источник:** `HeartRate.pano_threshold` (по `heart_rate_test_id`)

### 4. Сила ног — `leg_strength`
**Колонка:** J
**Источник:** `SpeedStrength.jump_static` — среднее арифметическое всех замеров
```
leg_strength = avg(jump_static)
```

### 5. Дифференцировка, левая рука — `diff_left`
**Колонка:** N
**Источник:** `Differentiation.left_error` — средняя ошибка левой руки (%)
```
diff_left = round(left_error, 1)
```

### 6. Дифференцировка, правая рука — `diff_right`
**Колонка:** O
**Источник:** `Differentiation.right_error` — средняя ошибка правой руки (%)
```
diff_right = round(right_error, 1)
```

### 7. Ноги — `diff_legs`
**Колонка:** P
**Источник:** `SpeedStrength.diff_error` (если не null); иначе вычисляется из `diff_actual_values` и `diff_target_values`:
```
calc_error(actual, target):
    n = min(len(actual), len(target))
    total = 0
    for i in range(n):
        if target[i] != 0:
            total += abs(actual[i] - target[i]) / target[i] * 100
    return total / n
```

### 8. Координация ног — `coord_legs`
**Колонка:** Q
**Источник:** Среднее всех значений из `jump_with_run` и `jump_without_run`
```
coord_legs = avg(jump_with_run + jump_without_run)
```

### 9. Индекс координации — `coord_index`
**Колонка:** R
**Формула:**
```
coord_index = (max(jump_with_run) - max(jump_without_run)) / max(jump_without_run) * 100
```

### 10. Упругость — `elasticity`
**Колонка:** S
**Формула:**
```
elasticity = (max(jump_without_run) - max(jump_static)) / max(jump_static) * 100
```

### 11. Заключение — `conclusion`
**Колонка:** U
**Формула:** Среднее всех статусов измерений тестирования.

Маппинг статусов:

- **good** → 2 балла → Высокий
- **warning** → 1 балл → Средний
- **danger** → 0 баллов → Низкий

Учитываются статусы:
- `Dynamometry`: `left_status`, `right_status`, `overall_status`
- `Differentiation`: `left_status`, `right_status`
- `SpeedStrength`: `run_status`, `norun_status`, `static_status`, `diff_movement_status`

```
avg = round(sum(scores) / len(scores))
conclusion = {2: "Высокий", 1: "Средний", 0: "Низкий"}[avg]
```

---

## Строки статистики

Вычисляются для полей `diff_left`, `diff_right`, `diff_legs` по всем спортсменам в запросе.

- **{field}_mean** — `statistics.mean(values)`
- **{field}_std_err** — `statistics.stdev(values) / sqrt(n)`
- **{field}_sigma** — `statistics.stdev(values)`

Плейсхолдеры в шаблоне (строки 11–13):
- `{diff_left_mean}`, `{diff_right_mean}`, `{diff_legs_mean}`
- `{diff_left_std_err}`, `{diff_right_std_err}`, `{diff_legs_std_err}`
- `{diff_left_sigma}`, `{diff_right_sigma}`, `{diff_legs_sigma}`

Неиспользованные плейсхолдеры очищаются (`re.sub(r"\{[^}]+\}", "")`).

---

## Форматирование строк

Стили каждой колонки копируются из первой строки данных шаблона (row 10) через `copy()`.

Для строк статистики дополнительно устанавливается `bottom=thin` если у скопированного стиля `bottom=None` (т.к. в шаблоне нижняя граница формируется следующей строкой, а строка статистики может быть последней).

Высота строк данных копируется из первой строки данных шаблона. Высота строк статистики — 15pt.

---

## Основные файлы

- `report_generator.py` — функция `generate_report(athletes, stats_values, template_path)`
- `app.py` — эндпоинт `POST /api/report/generate`
- `report_template_v2.xlsx` — шаблон отчёта
