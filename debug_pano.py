import openpyxl, math

wb = openpyxl.load_workbook('time_fhb.xlsx')
ws = wb.active

data = []
for row in ws.iter_rows(min_row=4, max_row=165, values_only=True):
    t, hr = row
    if t in ('Время', 'Среднее') or hr == '--' or hr is None:
        continue
    try:
        if isinstance(t, str):
            parts = t.split(':')
            ts = '%02d:%02d' % (int(parts[0]), int(parts[1]))
        else:
            ts = '%02d:%02d' % (t.hour, t.minute)
        data.append({'time': ts, 'hr': int(hr)})
    except:
        pass

# find max
max_idx = 0
for i in range(len(data)):
    if data[i]['hr'] > data[max_idx]['hr']:
        max_idx = i

print('Max HR:', data[max_idx])
print('Total data points:', len(data))
print('Recovery points after peak:', len(data[max_idx+1:]))
print('Last 10 points:', data[-10:])

recovery = data[max_idx+1:]
rec_sec = []
for r in recovery:
    h, m = int(r['time'].split(':')[0]), int(r['time'].split(':')[1])
    s0_h, s0_m = int(recovery[0]['time'].split(':')[0]), int(recovery[0]['time'].split(':')[1])
    rec_sec.append(h*3600 + m*60 - (s0_h*3600 + s0_m*60))

print('Recovery duration (sec):', rec_sec[-1] if rec_sec else 0)

window_start = 0
results = []
for i in range(len(recovery)):
    if rec_sec[i] - rec_sec[window_start] >= 30:
        win_hr = [r['hr'] for r in recovery[window_start:i+1]]
        if len(win_hr) >= 2:
            mean = sum(win_hr) / len(win_hr)
            std = math.sqrt(sum((v - mean)**2 for v in win_hr) / len(win_hr))
            results.append({
                'idx': i, 'time': recovery[i]['time'],
                'hr': recovery[i]['hr'], 'std': round(std, 2)
            })
            if std < 2.5:
                all_stable = True
                check_start = i + 1
                for j in range(check_start, len(recovery)):
                    if rec_sec[j] - rec_sec[check_start] >= 30:
                        nhr = [r['hr'] for r in recovery[check_start:j+1]]
                        if len(nhr) >= 2:
                            nm = sum(nhr) / len(nhr)
                            ns = math.sqrt(sum((v - nm)**2 for v in nhr) / len(nhr))
                            if ns >= 2.5:
                                all_stable = False
                                break
                if all_stable:
                    print('STABILIZATION POINT:', recovery[i]['time'], recovery[i]['hr'], 'std:', results[-1]['std'])
                    break
        window_start = i

print('Total windows found:', len(results))
print('Last 10 windows:')
for r in results[-10:]:
    print(r)
