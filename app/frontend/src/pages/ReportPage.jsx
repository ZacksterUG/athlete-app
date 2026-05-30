import { useState, useEffect, useCallback } from 'react'
import {
  Container, Box, Card, CardContent, CardHeader, Button, TextField,
  Paper, Chip, Typography, Avatar, Alert, CircularProgress,
  FormControl, InputLabel, Select, MenuItem, IconButton,
} from '@mui/material'
import {
  FileText, UserPlus, Trash2, Download, User, Calendar,
} from 'lucide-react'
import { getSessions, getHeartRates, generateReport } from '../services/api'
import AthleteSelector from '../components/AthleteSelector'

export default function ReportPage() {
  const [athletes, setAthletes] = useState([])
  const [selectorOpen, setSelectorOpen] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [sessionsCache, setSessionsCache] = useState({})
  const [hrCache, setHrCache] = useState({})

  const loadSessions = useCallback(async (athleteId) => {
    if (sessionsCache[athleteId]) return
    try {
      const data = await getSessions(athleteId)
      setSessionsCache((prev) => ({ ...prev, [athleteId]: data }))
    } catch { /* ignore */ }
  }, [sessionsCache])

  const loadHeartRates = useCallback(async (athleteId) => {
    if (hrCache[athleteId]) return
    try {
      const data = await getHeartRates(athleteId)
      setHrCache((prev) => ({ ...prev, [athleteId]: data }))
    } catch { /* ignore */ }
  }, [hrCache])

  const addAthlete = useCallback((athlete) => {
    if (athletes.find((a) => a.id === athlete.id)) return
    setAthletes((prev) => [...prev, { ...athlete, sessionId: '', hrId: '' }])
    loadSessions(athlete.id)
    loadHeartRates(athlete.id)
  }, [athletes, loadSessions, loadHeartRates])

  const removeAthlete = (athleteId) => {
    setAthletes((prev) => prev.filter((a) => a.id !== athleteId))
  }

  const updateAthlete = (athleteId, field, value) => {
    setAthletes((prev) => prev.map((a) => a.id === athleteId ? { ...a, [field]: value } : a))
  }

  const handleGenerate = async () => {
    const valid = athletes.filter((a) => a.sessionId)
    if (valid.length === 0) {
      setError('Добавьте хотя бы одного спортсмена с выбранным тестированием')
      return
    }
    setError('')
    setGenerating(true)
    try {
      const users = valid.map((a) => ({
        id: a.id,
        test_id: a.sessionId,
        heart_rate_test_id: a.hrId || undefined,
      }))
      const blob = await generateReport(users)
      const url = URL.createObjectURL(blob)
      const aEl = document.createElement('a')
      aEl.href = url
      const date = new Date().toISOString().split('T')[0]
      aEl.download = `report_${date}.xlsx`
      document.body.appendChild(aEl)
      aEl.click()
      document.body.removeChild(aEl)
      URL.revokeObjectURL(url)
    } catch (e) {
      setError('Ошибка при формировании отчёта: ' + (e.response?.data?.error || e.message))
    }
    setGenerating(false)
  }

  return (
    <Container maxWidth="xl" sx={{ py: 5 }}>
      {/* Athletes list card */}
      <Card sx={{ mb: 4 }}>
        <CardHeader
          title="Формирование отчёта"
          subheader="Добавьте спортсменов и выберите тестирования для включения в отчёт"
          avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><FileText size={20} /></Avatar>}
        />
        <CardContent>
          {athletes.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Список спортсменов пуст. Добавьте спортсменов для формирования отчёта.
              </Typography>
              <Button variant="contained" size="large" startIcon={<UserPlus size={20} />} onClick={() => setSelectorOpen(true)} sx={{ px: 6, py: 2, borderRadius: 3 }}>
                Добавить спортсмена
              </Button>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {athletes.map((athlete) => {
                const sessions = sessionsCache[athlete.id] || []
                const hrRecords = hrCache[athlete.id] || []
                return (
                  <Paper key={athlete.id} variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 3, flexWrap: 'wrap' }}>
                      <Avatar sx={{ width: 48, height: 48, bgcolor: 'primary.main', fontWeight: 700, fontSize: 18 }}>
                        {athlete.fio.charAt(0)}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 200 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem' }}>{athlete.fio}</Typography>
                        <Box sx={{ display: 'flex', gap: 2, mt: 0.3 }}>
                          <Typography variant="caption" color="text.secondary">{athlete.birth_date}</Typography>
                          <Typography variant="caption" color="text.secondary">{athlete.group_name}</Typography>
                        </Box>
                      </Box>
                      <IconButton onClick={() => removeAthlete(athlete.id)} color="error" size="small" sx={{ mt: 0.5 }}>
                        <Trash2 size={18} />
                      </IconButton>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 2, mt: 2, flexWrap: 'wrap' }}>
                      <FormControl sx={{ flex: '1 1 250px', minWidth: 200 }}>
                        <InputLabel>Тестирование *</InputLabel>
                        <Select
                          value={athlete.sessionId}
                          label="Тестирование *"
                          onChange={(e) => updateAthlete(athlete.id, 'sessionId', e.target.value)}
                        >
                          {sessions.length === 0 && (
                            <MenuItem disabled><em>Нет тестирований</em></MenuItem>
                          )}
                          {sessions.map((s) => (
                            <MenuItem key={s.id} value={s.id}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Calendar size={14} style={{ color: '#64748b' }} />
                                {new Date(s.test_date).toLocaleDateString('ru-RU')}
                              </Box>
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <FormControl sx={{ flex: '1 1 250px', minWidth: 200 }}>
                        <InputLabel>Показатели ЧСС</InputLabel>
                        <Select
                          value={athlete.hrId}
                          label="Показатели ЧСС"
                          onChange={(e) => updateAthlete(athlete.id, 'hrId', e.target.value)}
                        >
                          <MenuItem value=""><em>Не выбрано</em></MenuItem>
                          {hrRecords.map((r) => (
                            <MenuItem key={r.id} value={r.id}>
                              {new Date(r.test_date).toLocaleDateString('ru-RU')}
                              {r.pano_threshold ? ` (ПАНО: ${r.pano_threshold})` : ''}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Box>
                  </Paper>
                )
              })}

              <Button variant="outlined" size="large" startIcon={<UserPlus size={20} />} onClick={() => setSelectorOpen(true)} sx={{ borderRadius: 2 }}>
                Добавить ещё спортсмена
              </Button>
            </Box>
          )}

          {error && <Alert severity="error" sx={{ mt: 3, borderRadius: 2 }}>{error}</Alert>}
        </CardContent>
      </Card>

      {/* Action bar — only show when athletes exist */}
      {athletes.length > 0 && (
        <Paper sx={{ position: 'sticky', bottom: 24, zIndex: 40, p: 2.5, display: 'flex', gap: 2, justifyContent: 'center', bgcolor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderRadius: 3, border: 1, borderColor: 'rgba(255,255,255,0.5)', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}>
          <Button
            variant="contained"
            size="large"
            startIcon={generating ? <CircularProgress size={20} color="inherit" /> : <Download size={20} />}
            onClick={handleGenerate}
            disabled={generating || athletes.filter((a) => a.sessionId).length === 0}
            sx={{ borderRadius: 2 }}
          >
            {generating ? 'Формирование...' : 'Сформировать отчёт'}
          </Button>
        </Paper>
      )}

      {/* Athlete Selector Modal */}
      <AthleteSelector open={selectorOpen} onClose={() => setSelectorOpen(false)} onSelect={addAthlete} />
    </Container>
  )
}
