import { useState, useCallback, useEffect } from 'react'
import {
  Container, Box, Card, CardContent, CardHeader, Button,
  Paper, Chip, Typography, Avatar,
  Alert, AlertTitle, CircularProgress, List, ListItem, ListItemText,
  ListItemButton, ListItemAvatar, Divider,
} from '@mui/material'
import {
  BarChart3, Save, UploadCloud, Table as TableIcon, Clock, TrendingUp, X, Plus,
} from 'lucide-react'
import AthleteSelector from '../components/AthleteSelector'
import HeartRateChart from '../components/charts/HeartRateChart'
import { calculatePano, timeToSeconds } from '../utils/panoCalculator'
import { parseXLSX } from '../utils/excelParser'
import { createHeartRate, getHeartRates, getHeartRate } from '../services/api'

/* ─── File parsers ─── */
function parsePDF(file) {
  return Promise.resolve({ measurements: [], avg_hr: null, note: 'PDF парсинг — через бэкенд' })
}

/* ─── Main Page ─── */
export default function ChartsPage() {
  const [athlete, setAthlete] = useState(null)
  const [selectorOpen, setSelectorOpen] = useState(false)

  const [chartData, setChartData] = useState([])
  const [panoResult, setPanoResult] = useState(null)
  const [fileInfo, setFileInfo] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Saved heart rate records
  const [savedRecords, setSavedRecords] = useState([])
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [loadingRecords, setLoadingRecords] = useState(false)

  // Comparison
  const [comparisonIds, setComparisonIds] = useState([])
  const [comparisonData, setComparisonData] = useState([])

  // Load comparison data
  useEffect(() => {
    if (comparisonIds.length === 0) {
      setComparisonData([])
      return
    }
    Promise.all(comparisonIds.map((id) => getHeartRate(id))).then((results) => {
      const colors = ['#8b5cf6', '#f59e0b', '#10b981', '#ec4899', '#06b6d4']
      // Базовое время — от основного графика (текущие данные)
      const mainBaseSec = chartData.length > 0 ? timeToSeconds(chartData[0].time) : 0

      const compData = results.map((r, idx) => {
        const measurements = (r.measurements || []).map((m) => ({
          time: m.time || m.timestamp,
          hr: typeof m.hr === 'number' ? m.hr : parseInt(m.hr, 10),
        })).filter((m) => !isNaN(m.hr))

        // Группируем по минуте и распределяем
        const groups = {}
        measurements.forEach((m) => {
          if (!groups[m.time]) groups[m.time] = []
          groups[m.time].push(m)
        })

        const normalized = []
        for (const [timeKey, items] of Object.entries(groups)) {
          const step = items.length > 1 ? 60 / items.length : 0
          items.forEach((item, i) => {
            // Нормализуем относительно ОСНОВНОГО графика
            const itemSec = timeToSeconds(timeKey) - mainBaseSec
            normalized.push({
              ...item,
              _timeKey: timeKey,
              _subSec: i * step,
              _sec: itemSec + i * step,
            })
          })
        }
        normalized.sort((a, b) => a._sec - b._sec)

        return {
          id: r.id,
          date: r.test_date,
          pano: r.pano_threshold,
          avgHr: r.avg_hr,
          data: normalized,
          color: colors[idx % colors.length],
        }
      }).filter((c) => c.data.length > 0)
      setComparisonData(compData)
    })
  }, [comparisonIds])

  // Load saved heart rate records when athlete changes
  useEffect(() => {
    if (athlete) {
      setLoadingRecords(true)
      getHeartRates(athlete.id).then((data) => {
        setSavedRecords(data)
        setLoadingRecords(false)
      }).catch(() => setLoadingRecords(false))
      setSelectedRecord(null)
      setChartData([])
      setPanoResult(null)
      setFileInfo(null)
      setComparisonIds([])
      setComparisonData([])
    } else {
      setSavedRecords([])
      setSelectedRecord(null)
      setChartData([])
      setPanoResult(null)
      setFileInfo(null)
      setComparisonIds([])
      setComparisonData([])
    }
  }, [athlete])

  // Load a saved record
  const loadSavedRecord = useCallback(async (hrId) => {
    try {
      const data = await getHeartRate(hrId)
      const measurements = data.measurements || []
      // Normalize: ensure each measurement has time and hr
      const chartData = measurements.map((m) => ({
        time: m.time || m.timestamp,
        hr: typeof m.hr === 'number' ? m.hr : parseInt(m.hr, 10),
      })).filter((m) => !isNaN(m.hr))

      chartData.sort((a, b) => timeToSeconds(a.time) - timeToSeconds(b.time))
      setChartData(chartData)

      if (data.pano_threshold && chartData.length > 0) {
        const pano = calculatePano(chartData)
        setPanoResult(pano || { pano_hr: data.pano_threshold, avg_hr: data.avg_hr, test_duration: 0 })
      } else {
        setPanoResult({ pano_hr: data.pano_threshold, avg_hr: data.avg_hr, test_duration: 0 })
      }

      setSelectedRecord(hrId)
      // Clear comparison when loading a new record
      setComparisonIds([])
      setComparisonData([])
    } catch (err) {
      console.error(err)
      setError('Ошибка при загрузке данных: ' + err.message)
    }
  }, [])

  // File upload
  const handleFileUpload = useCallback(async (file) => {
    if (!file) return
    setProcessing(true)
    setError('')
    setFileInfo(null)
    setPanoResult(null)
    setChartData([])

    try {
      let result
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        result = await parseXLSX(file)
      } else if (file.name.endsWith('.pdf')) {
        result = await parsePDF(file)
      } else {
        setError('Поддерживаются только файлы .xlsx и .pdf')
        setProcessing(false)
        return
      }

      if (result.measurements.length === 0) {
        setError('Не удалось извлечь данные из файла. Проверьте формат.')
        setProcessing(false)
        return
      }

      // Sort by time
      result.measurements.sort((a, b) => timeToSeconds(a.time) - timeToSeconds(b.time))

      setFileInfo({ name: file.name, size: file.size, count: result.measurements.length, avgHr: result.avg_hr })
      setChartData(result.measurements)

      // Calculate PANO
      const pano = calculatePano(result.measurements)
      if (pano) {
        setPanoResult(pano)
      } else {
        setError('Не удалось определить ПАНО. Возможно, данные не содержат фазу восстановления.')
      }
    } catch (err) {
      console.error(err)
      setError('Ошибка при обработке файла: ' + err.message)
    }
    setProcessing(false)
  }, [])

  const handleSave = useCallback(async () => {
    if (!athlete || !chartData.length || !panoResult) return
    setSaving(true)
    try {
      await createHeartRate({
        athlete_id: athlete.id,
        test_date: new Date().toISOString().split('T')[0],
        athlete_name: athlete.fio,
        measurements: chartData.map((d) => ({ time: d.time, hr: d.hr })),
        avg_hr: panoResult.avg_hr,
        pano_threshold: panoResult.pano_hr,
        anp_threshold: null,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      // Обновить список сохранённых измерений
      const records = await getHeartRates(athlete.id)
      setSavedRecords(records)
      // Выбрать только что созданную запись
      if (records.length > 0) {
        setSelectedRecord(records[0].id)
      }
    } catch (err) {
      console.error(err)
      setError('Ошибка при сохранении: ' + err.message)
    }
    setSaving(false)
  }, [athlete, chartData, panoResult])

  return (
    <Container maxWidth="xl" sx={{ py: 5 }}>
      {/* Athlete selector bar */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          {athlete ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
              <Avatar sx={{ width: 56, height: 56, bgcolor: 'primary.main', fontSize: 22, fontWeight: 700 }}>
                {athlete.fio.charAt(0)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 200 }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>{athlete.fio}</Typography>
                <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', mt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">{athlete.birth_date}</Typography>
                  <Typography variant="caption" color="text.secondary">{athlete.group_name}</Typography>
                </Box>
              </Box>
              <Chip label="✓ Выбран" color="success" size="small" sx={{ mr: 1 }} />
              <Button variant="outlined" size="small" onClick={() => setSelectorOpen(true)}>Сменить</Button>
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                Выберите спортсмена для анализа данных пульса
              </Typography>
              <Button variant="contained" size="large" onClick={() => setSelectorOpen(true)}
                sx={{ px: 6, py: 2, borderRadius: 3 }}>
                Выбрать спортсмена
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* File Upload — only visible when athlete selected AND no saved record is being viewed */}
      {athlete && !selectedRecord && (
        <Card sx={{ mb: 4 }}>
          <CardHeader
            title="Загрузка данных пульса"
            subheader="Импортируйте XLSX или PDF-файл с результатами теста"
            avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><UploadCloud size={20} /></Avatar>}
          />
          <CardContent>
            <Box
              sx={{
                border: '2px dashed', borderColor: 'divider', borderRadius: 3, p: 6,
                textAlign: 'center', cursor: 'pointer', bgcolor: 'grey.50',
                '&:hover': { borderColor: 'primary.main', bgcolor: 'primary.50' },
              }}
              onClick={() => document.getElementById('hr-file-input').click()}
            >
              <input
                id="hr-file-input"
                type="file"
                accept=".xlsx,.xls,.pdf"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFileUpload(file)
              }}
            />
            <Box sx={{ width: 80, height: 80, mx: 'auto', mb: 3, borderRadius: 3, bgcolor: 'primary.100', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UploadCloud size={36} style={{ color: '#2563eb' }} />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Перетащите файл сюда</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              или нажмите для выбора (.xlsx, .pdf)
            </Typography>
            <Button variant="contained" size="large" sx={{ borderRadius: 2 }}>
              Выбрать файл
            </Button>
          </Box>

          {fileInfo && (
            <Paper variant="outlined" sx={{ p: 3, mt: 3, bgcolor: 'success.50', borderColor: 'success.200', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                {fileInfo.name.endsWith('.pdf') ? <FileText size={20} style={{ color: '#10b981' }} /> : <TableIcon size={20} style={{ color: '#10b981' }} />}
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontWeight: 600 }}>{fileInfo.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {fileInfo.count} замеров
                    {fileInfo.avgHr && ` · Средняя ЧСС: ${fileInfo.avgHr} уд/мин`}
                  </Typography>
                </Box>
                <Chip label="Загружен" color="success" size="small" />
              </Box>
            </Paper>
          )}

          {processing && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={32} />
              <Typography sx={{ ml: 2 }}>Обработка данных...</Typography>
            </Box>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 3, borderRadius: 2 }}>
              <AlertTitle>Ошибка</AlertTitle>
              {error}
            </Alert>
          )}
        </CardContent>
      </Card>
      )}

      {/* Saved Heart Rate Records */}
      {athlete && (
        <Card sx={{ mb: 4 }}>
          <CardHeader
            title="Сохранённые измерения"
            subheader={selectedRecord ? 'Просмотр выбранной записи' : 'Выберите загрузку для просмотра'}
            avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><Clock size={20} /></Avatar>}
            action={
              selectedRecord ? (
                <Button variant="outlined" size="small" startIcon={<Plus size={16} />} onClick={() => setSelectedRecord(null)}>
                  Загрузить новый файл
                </Button>
              ) : null
            }
          />
          <CardContent>
            {loadingRecords && (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                <CircularProgress size={28} />
              </Box>
            )}
            {!loadingRecords && savedRecords.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                Нет сохранённых измерений. Загрузите файл XLSX/PDF для начала анализа.
              </Typography>
            )}
            {!loadingRecords && savedRecords.length > 0 && (
              <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
                {savedRecords.map((rec, i) => (
                  <ListItemButton
                    key={rec.id}
                    selected={selectedRecord === rec.id}
                    onClick={() => loadSavedRecord(rec.id)}
                    sx={{ borderBottom: i < savedRecords.length - 1 ? 1 : 0, borderColor: 'divider', py: 2 }}
                  >
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: selectedRecord === rec.id ? 'success.main' : 'primary.main' }}>
                        <TrendingUp size={18} />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography sx={{ fontWeight: 600 }}>
                            {new Date(rec.test_date).toLocaleDateString('ru-RU')}
                          </Typography>
                          {rec.pano_threshold && (
                            <Chip label={`ПАНО: ${rec.pano_threshold}`} size="small" color="error" variant="outlined" sx={{ height: 20, fontSize: '0.7rem' }} />
                          )}
                        </Box>
                      }
                      secondary={`${rec.measurement_count} замеров · Средняя ЧСС: ${rec.avg_hr || '—'} уд/мин`}
                    />
                    {selectedRecord === rec.id && <Chip label="Выбрано" color="success" size="small" />}
                  </ListItemButton>
                ))}
              </Paper>
            )}
          </CardContent>
        </Card>
      )}

      {/* Chart + Results */}
      {chartData.length > 0 && (
        <Card sx={{ mb: 4 }}>
          <CardHeader
            title="График ЧСС с определением ПАНО"
            subheader="Метод точки стабилизации"
            avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><BarChart3 size={20} /></Avatar>}
          />
          <CardContent>
            <Paper variant="outlined" sx={{ p: 2, mb: 4, borderRadius: 3 }}>
              <HeartRateChart
                data={chartData}
                panoThreshold={panoResult?.pano_hr}
                panoTime={panoResult?.pano_time}
                maxHr={panoResult?.max_hr}
                maxTime={panoResult?.max_time}
                stabilizationHr={panoResult?.stabilization_hr}
                stabilizationTime={panoResult?.stabilization_time}
                comparisonData={comparisonData}
              />
            </Paper>

            {panoResult && (
              <Paper variant="outlined" sx={{ p: 4, bgcolor: 'grey.50', borderRadius: 3 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', display: 'block', textAlign: 'center', mb: 3, letterSpacing: 1, color: 'text.secondary' }}>
                  Результаты анализа
                </Typography>
                <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {/* ПАНО */}
                  <Paper sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1, maxWidth: 200, bgcolor: 'error.50', border: 1, borderColor: 'error.main' }}>
                    <Typography variant="h3" sx={{ fontWeight: 900, color: 'error.main' }}>{panoResult.pano_hr}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 500 }}>ПАНО (уд/мин)</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, bgcolor: 'error.50', px: 1.5, py: 0.5, borderRadius: 1, fontWeight: 500 }}>
                      {panoResult.pano_time}
                    </Typography>
                  </Paper>
                  {/* Max HR */}
                  <Paper sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1, maxWidth: 200 }}>
                    <Typography variant="h3" sx={{ fontWeight: 900, color: 'primary.main' }}>{panoResult.max_hr}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 500 }}>Максимальная ЧСС</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{panoResult.max_time}</Typography>
                  </Paper>
                  {/* Avg HR */}
                  {panoResult.avg_hr && (
                    <Paper sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1, maxWidth: 200 }}>
                      <Typography variant="h3" sx={{ fontWeight: 900, color: 'primary.main' }}>{panoResult.avg_hr}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 500 }}>Средняя ЧСС</Typography>
                    </Paper>
                  )}
                  {/* Duration */}
                  <Paper sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1, maxWidth: 200 }}>
                    <Typography variant="h3" sx={{ fontWeight: 900, color: 'primary.main' }}>{panoResult.test_duration}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 500 }}>Время теста (мин)</Typography>
                  </Paper>
                  {/* Stabilization */}
                  <Paper sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1, maxWidth: 200, bgcolor: 'info.50' }}>
                    <Typography variant="h3" sx={{ fontWeight: 900, color: 'info.main' }}>{panoResult.stabilization_hr}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 500 }}>Стабилизация</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{panoResult.stabilization_time}</Typography>
                  </Paper>
                </Box>
              </Paper>
            )}
          </CardContent>
        </Card>
      )}

      {/* Comparison section */}
      {chartData.length > 0 && savedRecords.length > 1 && (
        <Card sx={{ mb: 4 }}>
          <CardHeader
            title="Наложение графиков"
            subheader="Отметьте предыдущие измерения для сравнения"
            avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><TrendingUp size={20} /></Avatar>}
          />
          <CardContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {savedRecords
                .filter((rec) => rec.id !== selectedRecord)
                .map((rec) => {
                  const isChecked = comparisonIds.includes(rec.id)
                  return (
                    <Paper
                      key={rec.id}
                      variant="outlined"
                      sx={{
                        p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', flexWrap: 'wrap', gap: 2,
                        borderColor: isChecked ? 'primary.main' : 'divider',
                        bgcolor: isChecked ? 'primary.50' : 'background.paper',
                      }}
                      onClick={() => {
                        if (isChecked) setComparisonIds((prev) => prev.filter((id) => id !== rec.id))
                        else setComparisonIds((prev) => [...prev, rec.id])
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{
                          width: 24, height: 24, borderRadius: 1, border: 2,
                          borderColor: isChecked ? 'primary.main' : 'grey.300',
                          bgcolor: isChecked ? 'primary.main' : 'transparent',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          {isChecked && <X size={16} style={{ color: '#fff' }} />}
                        </Box>
                        <Typography sx={{ fontWeight: 700 }}>
                          {new Date(rec.test_date).toLocaleDateString('ru-RU')}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {rec.pano_threshold && (
                          <Typography variant="body2" color="text.secondary">
                            ПАНО: <strong style={{ color: '#ef4444' }}>{rec.pano_threshold}</strong> уд/мин
                          </Typography>
                        )}
                        {rec.avg_hr && (
                          <Typography variant="body2" color="text.secondary">
                            Средняя: <strong>{rec.avg_hr}</strong> уд/мин
                          </Typography>
                        )}
                        <Typography variant="body2" color="text.secondary">
                          {rec.measurement_count} замеров
                        </Typography>
                      </Box>
                    </Paper>
                  )
                })}
            </Box>

            {/* Results for each comparison */}
            {comparisonData.length > 0 && (
              <Box sx={{ mt: 4 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 3 }}>Результаты анализа для сравнений</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {comparisonData.map((comp) => (
                    <Paper key={comp.id} variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                        <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: comp.color }} />
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                          {new Date(comp.date).toLocaleDateString('ru-RU')}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
                        {comp.pano && (
                          <Paper sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1, maxWidth: 200, bgcolor: 'error.50', border: 1, borderColor: 'error.main' }}>
                            <Typography variant="h4" sx={{ fontWeight: 900, color: 'error.main' }}>{comp.pano}</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 500 }}>ПАНО (уд/мин)</Typography>
                          </Paper>
                        )}
                        {comp.avgHr && (
                          <Paper sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1, maxWidth: 200 }}>
                            <Typography variant="h4" sx={{ fontWeight: 900, color: 'primary.main' }}>{comp.avgHr}</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 500 }}>Средняя ЧСС</Typography>
                          </Paper>
                        )}
                        <Paper sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1, maxWidth: 200 }}>
                          <Typography variant="h4" sx={{ fontWeight: 900, color: 'primary.main' }}>{comp.data.length}</Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 500 }}>Замеров</Typography>
                        </Paper>
                      </Box>
                    </Paper>
                  ))}
                </Box>
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action bar — only for newly uploaded (not saved) data */}
      {chartData.length > 0 && !selectedRecord && (
        <Paper sx={{ position: 'sticky', bottom: 24, zIndex: 40, p: 2.5, display: 'flex', gap: 2, justifyContent: 'center', bgcolor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderRadius: 3, border: 1, borderColor: 'rgba(255,255,255,0.5)', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}>
          <Button variant="contained" size="large" startIcon={<Save size={20} />} onClick={handleSave} disabled={saving} sx={{ borderRadius: 2 }}>
            {saving ? 'Сохранение...' : 'Сохранить'}
          </Button>
          {saved && <Chip label="Сохранено!" color="success" size="small" sx={{ borderRadius: 2, fontWeight: 600, alignSelf: 'center' }} />}
        </Paper>
      )}

      {/* Athlete Selector Modal */}
      <AthleteSelector open={selectorOpen} onClose={() => setSelectorOpen(false)} onSelect={setAthlete} />
    </Container>
  )
}
