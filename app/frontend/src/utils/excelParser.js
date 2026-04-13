import * as XLSX from 'xlsx'

/**
 * Excel/Google Sheets хранит время как дробную часть суток.
 * Например 09:31 = 0.396527... = (9*3600+31*60)/86400
 * 
 * Без cellDates это будет число. С cellDates — может быть Date или число.
 */
function excelTimeToHMS(val) {
  if (val === null || val === undefined || val === '--') return null
  
  // Date object
  if (val instanceof Date) {
    return `${String(val.getHours()).padStart(2, '0')}:${String(val.getMinutes()).padStart(2, '0')}`
  }
  
  // String like "09:31" or "9:31"
  if (typeof val === 'string') {
    const trimmed = val.trim()
    if (!trimmed || trimmed === '--') return null
    const parts = trimmed.split(':')
    if (parts.length >= 2) {
      return `${String(parseInt(parts[0], 10)).padStart(2, '0')}:${String(parseInt(parts[1], 10)).padStart(2, '0')}`
    }
    return null
  }
  
  // Number (Excel time fraction of a day)
  if (typeof val === 'number') {
    // If val < 1, it's a fraction of a day (time only)
    // If val > 1, it might be a date+time
    let totalSeconds
    if (val < 1) {
      totalSeconds = Math.round(val * 86400)
    } else {
      // Excel serial date: subtract integer part (days since epoch)
      totalSeconds = Math.round((val % 1) * 86400)
    }
    // Handle negative or wrap
    if (totalSeconds < 0) totalSeconds += 86400
    const h = Math.floor(totalSeconds / 3600) % 24
    const m = Math.floor((totalSeconds % 3600) / 60)
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }
  
  return null
}

export function parseXLSX(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        // Try with cellDates first, then without
        const wb = XLSX.read(e.target.result, { type: 'array', cellDates: true })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null })

        const measurements = []
        let avgHr = null

        for (let i = 0; i < rows.length; i++) {
          const [timeVal, hrVal] = rows[i] || []
          
          // Check for header/average rows
          if (timeVal === 'Среднее' && typeof hrVal === 'number') {
            avgHr = hrVal
            continue
          }
          if (timeVal === 'Время' || timeVal === 'Среднее') continue

          // Parse time
          const timeStr = excelTimeToHMS(timeVal)
          if (!timeStr) continue

          // Parse HR — skip '--', null, empty
          if (hrVal === '--' || hrVal === null || hrVal === undefined) continue
          let hr
          if (typeof hrVal === 'number') {
            hr = hrVal
          } else if (typeof hrVal === 'string') {
            hr = parseInt(hrVal, 10)
          } else {
            hr = parseInt(String(hrVal), 10)
          }
          if (isNaN(hr) || hr <= 0) continue

          measurements.push({ time: timeStr, hr })
        }

        console.log('Parsed XLSX:', measurements.length, 'measurements, avgHr:', avgHr)
        if (measurements.length > 0) {
          console.log('First:', measurements[0], 'Last:', measurements[measurements.length - 1])
          console.log('Sample:', measurements.slice(0, 5))
        }

        resolve({ measurements, avg_hr: avgHr })
      } catch (err) {
        console.error('XLSX parse error:', err)
        reject(err)
      }
    }
    reader.onerror = reject
    reader.readAsArrayBuffer(file)
  })
}
