import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Label,
  ResponsiveContainer,
} from 'recharts'
import { useMemo } from 'react'

function timeToSeconds(timeStr) {
  if (!timeStr) return 0
  const parts = String(timeStr).split(':')
  const h = parseInt(parts[0], 10) || 0
  const m = parseInt(parts[1], 10) || 0
  const s = parts.length >= 3 ? (parseInt(parts[2], 10) || 0) : 0
  return h * 3600 + m * 60 + s
}

function secondsToTime(totalSec, baseH) {
  const h = baseH + Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Нормализуем данные. Если в одну минуту попадает N замеров,
 * распределяем их равномерно: 0, 60/N, 2*60/N, ...
 */
function normalizeData(data) {
  if (!data.length) return { normalized: [], baseSec: 0, baseH: 9 }

  const baseSec = timeToSeconds(data[0].time)
  const baseH = Math.floor(baseSec / 3600)

  // Группируем по минуте
  const groups = {}
  data.forEach((d, i) => {
    const key = d.time // HH:MM
    if (!groups[key]) groups[key] = []
    groups[key].push({ ...d, origIndex: i })
  })

  // Распределяем внутри каждой минуты
  const normalized = []
  for (const [timeKey, items] of Object.entries(groups)) {
    const step = items.length > 1 ? 60 / items.length : 0
    items.forEach((item, idx) => {
      const secFromStart = timeToSeconds(timeKey) - baseSec
      item._sec = secFromStart + idx * step
      item._displayTime = secondsToTime(secFromStart + idx * step, baseH)
      normalized.push(item)
    })
  }

  return { normalized, baseSec, baseH }
}

function computeIntersection(maxSecRel, maxHr, stabSecRel, stabHr) {
  if (stabSecRel <= 0 || maxSecRel <= 0) return null
  const s1 = stabHr / stabSecRel
  const s2 = -maxHr / maxSecRel
  const denom = s1 - s2
  if (denom === 0) return null
  const xRel = maxHr / denom
  const yCross = s1 * xRel
  if (xRel < 0 || yCross < 0) return null
  return { xSecRel: xRel, yCross, panoHr: Math.round(yCross) }
}

export default function HeartRateChart({
  data = [],
  panoThreshold,
  panoTime,
  maxHr,
  maxTime,
  stabilizationHr,
  stabilizationTime,
  comparisonData = [],
}) {
  const { normalized, baseSec, baseH } = useMemo(() => normalizeData(data), [data])

  // Позиции точек в нормализованных данных (с учётом размазывания внутри минуты)
  const [maxLineSec, stabLineSec] = useMemo(() => {
    let maxPos = maxTime ? timeToSeconds(maxTime) - baseSec : null
    let stabPos = stabilizationTime ? timeToSeconds(stabilizationTime) - baseSec : null

    if (maxTime && maxHr && normalized.length) {
      let bestIdx = -1, bestHr = -1
      normalized.forEach((d, i) => {
        if (d.time === maxTime && d.hr >= bestHr) { bestHr = d.hr; bestIdx = i }
      })
      if (bestIdx >= 0) maxPos = normalized[bestIdx]._sec
    }
    if (stabilizationTime && normalized.length) {
      let idx = -1
      normalized.forEach((d, i) => {
        if (d.time === stabilizationTime && idx === -1) idx = i
      })
      if (idx >= 0) stabPos = normalized[idx]._sec
    }
    return [maxPos, stabPos]
  }, [normalized, maxTime, maxHr, stabilizationTime, baseSec])

  const intersection = useMemo(() => {
    return computeIntersection(maxLineSec, maxHr, stabLineSec, stabilizationHr)
  }, [maxLineSec, maxHr, stabLineSec, stabilizationHr])

  const line1Data = useMemo(() => {
    if (stabLineSec == null || !stabilizationHr) return []
    return [
      { _sec: 0, _r1: 0 },
      { _sec: stabLineSec, _r1: stabilizationHr },
    ]
  }, [stabLineSec, stabilizationHr])

  const line2Data = useMemo(() => {
    if (maxLineSec == null || !maxHr) return []
    return [
      { _sec: 0, _r2: maxHr },
      { _sec: maxLineSec, _r2: 0 },
    ]
  }, [maxLineSec, maxHr])

  // Особые точки — теперь ищем по ближайшему _sec
  const specialIndices = useMemo(() => {
    const indices = { max: -1, stab: -1, pano: -1 }
    if (maxTime && maxHr) {
      let bestIdx = -1, bestHr = -1
      normalized.forEach((d, i) => { if (d.time === maxTime && d.hr >= bestHr) { bestHr = d.hr; bestIdx = i } })
      indices.max = bestIdx
    }
    if (stabilizationTime) {
      normalized.forEach((d, i) => { if (d.time === stabilizationTime && indices.stab === -1) indices.stab = i })
    }
    if (intersection?.xSecRel) {
      let closestIdx = -1, closestDiff = Infinity
      normalized.forEach((d, i) => {
        const diff = Math.abs(d._sec - intersection.xSecRel)
        if (diff < closestDiff) { closestDiff = diff; closestIdx = i }
      })
      indices.pano = closestIdx
    }
    return indices
  }, [normalized, maxTime, maxHr, stabilizationTime, intersection])

  // Объединяем данные с сравнениями (интерполяция к ближайшей точке)
  const mergedData = useMemo(() => {
    if (!comparisonData.length) return normalized.map((d, i) => ({ ...d, _idx: i }))

    // Создаём массивы точек для каждого сравнения
    const compArrays = comparisonData.map((comp) =>
      comp.data.map((d) => ({
        sec: timeToSeconds(d._timeKey || d.time) - baseSec + (d._subSec || 0),
        hr: d.hr,
      })).sort((a, b) => a.sec - b.sec)
    )

    return normalized.map((d, i) => {
      const merged = { ...d, _idx: i }
      compArrays.forEach((compArr, ci) => {
        // Находим ближайшую точку сравнения
        let closestHr = null
        let minDist = Infinity
        for (const p of compArr) {
          const dist = Math.abs(p.sec - d._sec)
          if (dist < minDist) { minDist = dist; closestHr = p.hr }
        }
        merged[`comp${ci}`] = closestHr
      })
      return merged
    })
  }, [normalized, comparisonData, baseSec])

  const dotRenderer = (props) => {
    const { cx, cy, index } = props
    if (!cx || !cy || isNaN(cx) || isNaN(cy)) return null
    const idx = props.payload?._idx ?? index
    if (idx === specialIndices.max) {
      return <g><circle cx={cx} cy={cy} r={12} fill="#ef4444" opacity={0.15} /><circle cx={cx} cy={cy} r={7} fill="#ef4444" stroke="white" strokeWidth={2.5} /></g>
    }
    if (idx === specialIndices.stab) {
      return <g><circle cx={cx} cy={cy} r={12} fill="#10b981" opacity={0.15} /><circle cx={cx} cy={cy} r={7} fill="#10b981" stroke="white" strokeWidth={2.5} /></g>
    }
    if (idx === specialIndices.pano) {
      return <g><circle cx={cx} cy={cy} r={14} fill="#f59e0b" opacity={0.15} /><circle cx={cx} cy={cy} r={8} fill="#f59e0b" stroke="white" strokeWidth={3} /></g>
    }
    return <circle cx={cx} cy={cy} r={2.5} fill="#3b82f6" opacity={0.5} />
  }

  const panoLineSec = intersection?.xSecRel
  // Приоритет: panoThreshold — это реальное значение из данных (panoCalculator)
  // intersection.panoHr — математическое пересечение прямых (не всегда совпадает с данными)
  const panoHrValue = panoThreshold || intersection?.panoHr

  const panoLineSecFromData = specialIndices.pano >= 0 ? normalized[specialIndices.pano]._sec : null

  return (
    <ResponsiveContainer width="100%" height={450}>
      <ComposedChart data={mergedData} margin={{ top: 20, right: 80, left: 20, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          id="mainX"
          dataKey="_sec"
          type="number"
          stroke="#64748b"
          tick={{ fontSize: 11 }}
          label={{ value: 'Время', position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 13 }}
        />
        <YAxis
          id="mainY"
          stroke="#64748b"
          domain={[0, 200]}
          tick={{ fontSize: 11 }}
          label={{ value: 'ЧСС (уд/мин)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 13 }}
        />
        <Tooltip
          formatter={(value) => [`${value} уд/мин`, 'ЧСС']}
          labelFormatter={(secRel) => secondsToTime(secRel, baseH)}
        />

        {/* Прямая 1: от (0, 0) до точки стабилизации */}
        {line1Data.length === 2 && (
          <Line type="monotone" data={line1Data} dataKey="_r1" stroke="#8b5cf6" strokeWidth={2.5} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
        )}

        {/* Прямая 2: от (0, maxHr) до оси X под точкой максимума */}
        {line2Data.length === 2 && (
          <Line type="monotone" data={line2Data} dataKey="_r2" stroke="#ef4444" strokeWidth={2.5} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
        )}

        {/* Вертикальная линия ПАНО */}
        {panoLineSecFromData != null && (
          <ReferenceLine
            x={panoLineSecFromData}
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="8 4"
            label={
              <Label
                value={`ПАНО: ${panoHrValue} уд/мин`}
                position="top"
                fill="#f59e0b"
                fontSize={13}
                fontWeight="700"
                style={{ backgroundColor: 'white', padding: '4px 10px', borderRadius: '6px', border: '2px solid #f59e0b' }}
              />
            }
          />
        )}

        {/* Вертикальная линия максимума */}
        {maxLineSec != null && (
          <ReferenceLine
            x={maxLineSec}
            stroke="#ef4444"
            strokeWidth={2}
            strokeDasharray="8 4"
            label={
              <Label
                value={`Макс: ${maxHr} уд/мин`}
                position="top"
                fill="#ef4444"
                fontSize={13}
                fontWeight="700"
                style={{ backgroundColor: 'white', padding: '4px 10px', borderRadius: '6px', border: '2px solid #ef4444' }}
              />
            }
          />
        )}

        {/* Линия ЧСС */}
        <Line
          type="monotone"
          dataKey="hr"
          stroke="#3b82f6"
          strokeWidth={3}
          dot={dotRenderer}
          activeDot={{ r: 6, fill: '#2563eb' }}
          name="ЧСС"
          isAnimationActive={false}
        />

        {/* Сравнительные данные — дополнительные колонки из mergedData */}
        {comparisonData.map((comp, i) => (
          <Line
            key={`comp-${comp.id}`}
            type="linear"
            dataKey={`comp${i}`}
            stroke={comp.color || '#8b5cf6'}
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={false}
            isAnimationActive={false}
          />
        ))}

        {/* Вертикальные линии ПАНО для сравнений */}
        {comparisonData.map((comp, i) => {
          if (!comp.pano || !comp.data.length) return null
          let closestSec = null
          let minDiff = Infinity
          comp.data.forEach((d) => {
            const diff = Math.abs(d.hr - comp.pano)
            if (diff < minDiff) { minDiff = diff; closestSec = d._sec }
          })
          if (closestSec == null) return null
          return (
            <ReferenceLine
              key={`pano-${comp.id}`}
              x={closestSec}
              stroke={comp.color || '#8b5cf6'}
              strokeWidth={1.5}
              strokeDasharray="4 3"
              opacity={0.5}
            />
          )
        })}
      </ComposedChart>
    </ResponsiveContainer>
  )
}
