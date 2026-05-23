/**
 * Расчёт ПАНО — находит точку пересечения двух прямых
 * и берёт значение ЧСС из ближайшей точки данных.
 */

export function timeToSeconds(timeStr) {
  if (!timeStr) return 0
  const parts = String(timeStr).split(':')
  const h = parseInt(parts[0], 10) || 0
  const m = parseInt(parts[1], 10) || 0
  const s = parts.length >= 3 ? (parseInt(parts[2], 10) || 0) : 0
  return h * 3600 + m * 60 + s
}

export function findStabilizationPoint(hrData, windowSec = 30, threshold = 2.5) {
  let maxIdx = 0
  let maxHr = 0
  hrData.forEach((d, i) => {
    if (d.hr >= maxHr) { maxHr = d.hr; maxIdx = i }
  })

  const recovery = hrData.slice(maxIdx + 1)
  if (recovery.length < 3) return null

  const t0 = timeToSeconds(recovery[0].time)
  const recoverySec = recovery.map((d) => timeToSeconds(d.time) - t0)

  const windowStds = []
  let windowStart = 0
  for (let i = 0; i < recovery.length; i++) {
    if (recoverySec[i] - recoverySec[windowStart] >= windowSec) {
      const windowHr = recovery.slice(windowStart, i + 1).map((d) => d.hr)
      if (windowHr.length >= 2) {
        const mean = windowHr.reduce((a, b) => a + b, 0) / windowHr.length
        const std = Math.sqrt(windowHr.reduce((s, v) => s + (v - mean) ** 2, 0) / windowHr.length)
        windowStds.push({ index: i, std })
      }
      windowStart = i
    }
  }

  if (windowStds.length < 3) return null

  let stableRun = 0
  for (let i = 0; i < windowStds.length; i++) {
    if (windowStds[i].std < threshold) {
      stableRun++
      if (stableRun >= 3) {
        const stabWindowIdx = i - 2
        const recoveryIdx = windowStds[stabWindowIdx].index
        return {
          index: maxIdx + 1 + recoveryIdx,
          time: recovery[recoveryIdx].time,
          hr: recovery[recoveryIdx].hr,
        }
      }
    } else {
      stableRun = 0
    }
  }

  return null
}

export function calculatePano(hrData) {
  if (!hrData || hrData.length < 5) return null

  // Нормализуем в относительные секунды
  const baseSec = timeToSeconds(hrData[0].time)
  const baseH = Math.floor(baseSec / 3600)
  const normalized = hrData.map((d) => ({
    ...d,
    _sec: timeToSeconds(d.time) - baseSec,
  }))

  // Максимум
  let maxIdx = 0
  let maxHr = 0
  normalized.forEach((d, i) => { if (d.hr >= maxHr) { maxHr = d.hr; maxIdx = i } })
  const maxSecRel = normalized[maxIdx]._sec

  // Стабилизация
  const stab = findStabilizationPoint(hrData)
  if (!stab) return null
  const stabSecRel = timeToSeconds(stab.time) - baseSec

  // Пересечение прямых
  // Прямая 1: от (0, 0) до (stabSecRel, stab.hr)
  // Прямая 2: от (0, maxHr) до (maxSecRel, 0)
  if (stabSecRel <= 0 || maxSecRel <= 0) return null

  const s1 = stab.hr / stabSecRel
  const s2 = -maxHr / maxSecRel
  const denom = s1 - s2
  if (denom === 0) return null

  const xRel = maxHr / denom

  // ПАНО — значение ЧСС в ближайшей точке данных к xRel
  let closestIdx = -1
  let closestDiff = Infinity
  normalized.forEach((d, i) => {
    const diff = Math.abs(d._sec - xRel)
    if (diff < closestDiff) { closestDiff = diff; closestIdx = i }
  })

  const panoHr = normalized[closestIdx].hr
  const panoSecRel = normalized[closestIdx]._sec
  const panoTotalSec = baseSec + panoSecRel
  const panoH = Math.floor(panoTotalSec / 3600)
  const panoM = Math.floor((panoTotalSec % 3600) / 60)
  const panoTime = `${String(panoH).padStart(2, '0')}:${String(panoM).padStart(2, '0')}`

  // Средняя ЧСС
  const validHr = hrData.filter((d) => d.hr !== null && d.hr !== '--').map((d) => d.hr)
  const avgHr = validHr.length ? Math.round(validHr.reduce((a, b) => a + b, 0) / validHr.length) : null

  // Длительность теста
  const lastSec = timeToSeconds(hrData[hrData.length - 1].time)
  const duration = Math.round((lastSec - baseSec) / 60)

  return {
    pano_hr: panoHr,
    pano_time: panoTime,
    max_hr: maxHr,
    max_time: hrData[maxIdx].time,
    stabilization_hr: stab.hr,
    stabilization_time: stab.time,
    avg_hr: avgHr,
    test_duration: duration,
  }
}
