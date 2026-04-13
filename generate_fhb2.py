"""
Генерирует time_fhb_2.xlsx — второй файл ЧСС для сравнения.
Структура аналогична time_fhb.xlsx: ~6 замеров в минуту, фазы теста.
"""
import openpyxl
from openpyxl import Workbook
import random

random.seed(42)

wb = Workbook()
ws = wb.active
ws.title = "Лист1"

# Фаза покоя (09:31-09:34): ЧСС ~90-110
# Фаза нагрузки (09:35-09:49): ЧСС растёт от 105 до 185
# Пик (09:47-09:49): макс ЧСС ~185
# Восстановление (09:50-09:56): ЧСС снижается от 140 до 85
# Стабилизация (09:53-09:58): ЧСС ~83-92

measurements = []

def add_time_range(start_h, start_m, end_h, end_m, hr_func, noise=3):
    """Добавляет замеры за указанный период."""
    from datetime import datetime, timedelta
    start = datetime(2024, 1, 1, start_h, start_m)
    end = datetime(2024, 1, 1, end_h, end_m)
    current = start
    total_seconds = (end - start).total_seconds()
    idx = 0
    while current <= end:
        elapsed = (current - start).total_seconds()
        progress = elapsed / total_seconds if total_seconds > 0 else 0
        hr = max(60, min(185, int(hr_func(progress) + random.gauss(0, noise))))
        measurements.append((current.strftime('%H:%M'), hr))
        current += timedelta(seconds=10)
        idx += 1

# Покой: 09:31-09:34, ЧСС ~93-100
add_time_range(9, 31, 9, 34, lambda p: 93 + 7 * p, noise=3)

# Начало нагрузки: 09:35-09:39, ЧСС ~105-135
add_time_range(9, 35, 9, 39, lambda p: 105 + 30 * p, noise=4)

# Нагрузка: 09:40-09:45, ЧСС ~135-162
add_time_range(9, 40, 9, 45, lambda p: 135 + 27 * p, noise=4)

# Пик нагрузки: 09:46-09:49, ЧСС ~160-172
add_time_range(9, 46, 9, 49, lambda p: 160 + 12 * p, noise=3)

# Восстановление: 09:50-09:53, ЧСС ~138-92
add_time_range(9, 50, 9, 53, lambda p: 138 - 46 * p, noise=5)

# Стабилизация: 09:54-09:58, ЧСС ~90-85
add_time_range(9, 54, 9, 58, lambda p: 90 - 5 * p, noise=2)

# Добавляем '--' примерно 5% замеров
final_measurements = []
for t, hr in measurements:
    if random.random() < 0.05:
        final_measurements.append((t, '--'))
    else:
        final_measurements.append((t, hr))

# Вычисляем среднюю ЧСС
valid_hrs = [hr for _, hr in final_measurements if hr != '--' and isinstance(hr, int)]
avg_hr = round(sum(valid_hrs) / len(valid_hrs))

print(f'Всего замеров: {len(final_measurements)}')
print(f'Средняя ЧСС: {avg_hr}')
print(f'Время: {final_measurements[0][0]} — {final_measurements[-1][0]}')

# Находим максимум
max_hr = max(hr for _, hr in final_measurements if isinstance(hr, int))
print(f'Максимум: {max_hr}')

# Записываем в файл
ws.append([None, None])  # строка 1 — пустая
ws.append(['Время', 'ЧСС'])  # строка 2
ws.append(['Среднее', avg_hr])  # строка 3

for t, hr in final_measurements:
    ws.append([t, hr])

# Пустая строка
ws.append([None, None])

# Дубликат заголовков
ws.append(['Время', 'ЧСС'])
ws.append(['Среднее', avg_hr])

# Пара пустых строк
ws.append(['09:59', '--'])
ws.append(['10:00', '--'])

wb.save('time_fhb_2.xlsx')
print('Файл time_fhb_2.xlsx сохранён!')
