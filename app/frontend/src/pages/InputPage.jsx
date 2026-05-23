import { useState, useEffect, useCallback } from 'react'
import {
  Container, Box, Card, CardContent, CardHeader, TextField, Button,
  TableContainer, Table, TableHead, TableBody, TableRow, TableCell,
  Paper, Chip, Typography, Avatar, InputAdornment, Select, MenuItem,
  FormControl, InputLabel, Divider, Alert, CircularProgress, Dialog,
  DialogTitle, DialogContent, DialogActions,
} from '@mui/material'
import {
  Dumbbell, Move, Zap, Save, Download, Trash2, UserPlus, User,
  Calendar, CheckCircle, Plus,
} from 'lucide-react'
import { Add as AddIcon, Edit as EditIcon } from '@mui/icons-material'
import { getSessions, createTestSession, updateTestSession, deleteTestSession, getSession } from '../services/api'
import AthleteSelector from '../components/AthleteSelector'

/* ─── Helpers ─── */
const statusConfig = {
  good: { label: '✓ Высокий', color: 'success' },
  warning: { label: '⚠ Средний', color: 'warning' },
  danger: { label: '✗ Низкий', color: 'error' },
}

const emptyDyn = () => ({ left: ['', '', ''], right: ['', '', ''], left_status: 'good', right_status: 'good', overall_status: 'good' })
const emptyDiff = () => ({ left_target: ['', '', ''], left_actual: ['', '', ''], right_target: ['', '', ''], right_actual: ['', '', ''], left_status: 'good', right_status: 'good' })
const emptySS = () => ({ withRun: ['', '', '', '', ''], withoutRun: ['', '', '', '', ''], staticJ: ['', '', '', '', ''], dTarget: ['', '', '', '', ''], dActual: ['', '', '', '', ''], run_status: 'good', norun_status: 'good', static_status: 'good', diff_status: 'good' })

function parseDyn(m) {
  if (!m) return emptyDyn()
  const ms = m.measurements || {}
  return { left: ms.left?.map(String) || ['', '', ''], right: ms.right?.map(String) || ['', '', ''], left_status: m.left_status || 'good', right_status: m.right_status || 'good', overall_status: m.overall_status || 'good' }
}
function parseDiff(d) {
  if (!d) return emptyDiff()
  return {
    left_target: (d.left_target_values || []).map(String),
    left_actual: (d.left_actual_values || []).map(String),
    right_target: (d.right_target_values || []).map(String),
    right_actual: (d.right_actual_values || []).map(String),
    left_status: d.left_status || 'good',
    right_status: d.right_status || 'good',
  }
}
function parseSS(ss) {
  if (!ss) return emptySS()
  return {
    withRun: (ss.jump_with_run || []).map(String),
    withoutRun: (ss.jump_without_run || []).map(String),
    staticJ: (ss.jump_static || []).map(String),
    dTarget: (ss.diff_target_values || []).map(String),
    dActual: (ss.diff_actual_values || []).map(String),
    run_status: ss.run_status || 'good',
    norun_status: ss.norun_status || 'good',
    static_status: ss.static_status || 'good',
    diff_status: ss.diff_movement_status || 'good',
  }
}

function StatusSelect({ value = 'good', onChange }) {
  return (
    <FormControl size="small" sx={{ minWidth: 140 }}>
      <Select value={value} onChange={(e) => onChange?.(e.target.value)} displayEmpty sx={{ borderRadius: 2 }}>
        <MenuItem value="good">✓ Высокий</MenuItem>
        <MenuItem value="warning">⚠ Средний</MenuItem>
        <MenuItem value="danger">✗ Низкий</MenuItem>
      </Select>
    </FormControl>
  )
}

function MeasurementInput({ value, onChange, onRemove, canRemove }) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
      <TextField type="number" size="small" value={value} onChange={(e) => onChange?.(e.target.value)} inputProps={{ step: 0.1, style: { textAlign: 'center', width: 60 } }} />
      <Button size="small" onClick={onRemove} disabled={!canRemove} sx={{ minWidth: 28, p: 0.5, color: canRemove ? 'error.main' : 'grey.300' }}>✕</Button>
    </Box>
  )
}

/* ─── Main Page ─── */
export default function InputPage() {
  // Athlete
  const [athlete, setAthlete] = useState(null)
  const [selectorOpen, setSelectorOpen] = useState(false)

  // Sessions
  const [sessions, setSessions] = useState([])
  const [selectedSessionId, setSelectedSessionId] = useState(null) // null | 'new' | number
  const [loadingSessions, setLoadingSessions] = useState(false)

  // Test data
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0])
  const [dyn, setDyn] = useState(emptyDyn())
  const [diff, setDiff] = useState(emptyDiff())
  const [ss, setSs] = useState(emptySS())

  // UI state
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState(false)

  // Load sessions when athlete changes
  useEffect(() => {
    if (!athlete) { setSessions([]); setSelectedSessionId(null); return }
    setLoadingSessions(true)
    getSessions(athlete.id).then((data) => {
      setSessions(data)
      setLoadingSessions(false)
      if (data.length === 0) {
        setSelectedSessionId('new')
        resetForms()
      } else {
        setSelectedSessionId(null)
      }
    }).catch(() => setLoadingSessions(false))
  }, [athlete])

  // Load session data
  const loadSession = useCallback(async (sessionId) => {
    if (sessionId === 'new') { resetForms(); return }
    if (!sessionId) { resetForms(); return }
    const data = await getSession(sessionId)
    setTestDate(data.test_date)
    if (data.dynamometry) setDyn(parseDyn(data.dynamometry))
    else setDyn(emptyDyn())
    if (data.differentiation) setDiff(parseDiff(data.differentiation))
    else setDiff(emptyDiff())
    if (data.speed_strength) setSs(parseSS(data.speed_strength))
    else setSs(emptySS())
  }, [getSession])

  useEffect(() => {
    if (selectedSessionId) loadSession(selectedSessionId)
  }, [selectedSessionId, loadSession])

  const resetForms = () => {
    setTestDate(new Date().toISOString().split('T')[0])
    setDyn(emptyDyn())
    setDiff(emptyDiff())
    setSs(emptySS())
  }

  const handleSessionChange = (e) => {
    const val = e.target.value
    if (val === 'new') { setSelectedSessionId('new'); return }
    setSelectedSessionId(val)
  }

  /* ─── Dyn helpers ─── */
  const calcStats = (vals) => {
    const nums = vals.map(Number).filter((v) => !isNaN(v))
    if (!nums.length) return { min: '—', max: '—', avg: '—' }
    return { min: Math.min(...nums).toFixed(1), max: Math.max(...nums).toFixed(1), avg: (nums.reduce((a, b) => a + b) / nums.length).toFixed(1) }
  }
  const lStat = calcStats(dyn.left); const rStat = calcStats(dyn.right)
  const all = [...dyn.left, ...dyn.right].map(Number).filter((v) => !isNaN(v))
  const oStat = all.length ? { min: Math.min(...all).toFixed(1), max: Math.max(...all).toFixed(1), avg: (all.reduce((a, b) => a + b) / all.length).toFixed(1) } : { min: '—', max: '—', avg: '—' }

  const setDynField = (key, val) => setDyn((d) => ({ ...d, [key]: val }))

  /* ─── Diff helpers ─── */
  const calcErr = (a, t) => {
    const aa = a.map(Number).filter((v) => !isNaN(v)); const tt = t.map(Number).filter((v) => !isNaN(v)); const n = Math.min(aa.length, tt.length)
    if (!n) return null; let sum = 0; for (let i = 0; i < n; i++) if (tt[i]) sum += Math.abs(aa[i] - tt[i]) / tt[i] * 100; return (sum / n).toFixed(1)
  }
  const lErr = calcErr(diff.left_actual, diff.left_target); const rErr = calcErr(diff.right_actual, diff.right_target)
  const setDiffField = (key, val) => setDiff((d) => ({ ...d, [key]: val }))

  /* ─── SS helpers ─── */
  const wrS = calcStats(ss.withRun); const worS = calcStats(ss.withoutRun); const stS = calcStats(ss.staticJ)
  const dErr = calcErr(ss.dActual, ss.dTarget)
  const setSsField = (key, val) => setSs((s) => ({ ...s, [key]: val }))

  /* ─── Save ─── */
  const handleSave = async () => {
    if (!athlete) return
    setSaving(true)
    const payload = {
      athlete_id: athlete.id,
      test_date: testDate,
      dynamometry: { measurements: { left: dyn.left.map(Number), right: dyn.right.map(Number) }, left_status: dyn.left_status, right_status: dyn.right_status, overall_status: dyn.overall_status },
      differentiation: { left_target_values: diff.left_target.map(Number), left_actual_values: diff.left_actual.map(Number), right_target_values: diff.right_target.map(Number), right_actual_values: diff.right_actual.map(Number), left_status: diff.left_status, right_status: diff.right_status },
      speed_strength: { jump_with_run: ss.withRun.map(Number), jump_without_run: ss.withoutRun.map(Number), jump_static: ss.staticJ.map(Number), diff_target_values: ss.dTarget.map(Number), diff_actual_values: ss.dActual.map(Number), run_status: ss.run_status, norun_status: ss.norun_status, static_status: ss.static_status, diff_movement_status: ss.diff_status },
    }
    try {
      if (selectedSessionId && selectedSessionId !== 'new') {
        await updateTestSession(selectedSessionId, payload)
      } else {
        await createTestSession(payload)
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      // Reload sessions
      const data = await getSessions(athlete.id)
      setSessions(data)
      if (!selectedSessionId || selectedSessionId === 'new') setSelectedSessionId(data[0]?.id || 'new')
    } catch (e) {
      console.error(e)
    }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!selectedSessionId || selectedSessionId === 'new') return
    await deleteTestSession(selectedSessionId)
    const data = await getSessions(athlete.id)
    setSessions(data)
    setSelectedSessionId(data[0]?.id || 'new')
    setDeleteDialog(false)
  }

  /* ─── Render ─── */
  const isNew = selectedSessionId === 'new'
  const hasSession = !!selectedSessionId

  return (
    <Container maxWidth="xl" sx={{ py: 5 }}>
      {/* Top Bar: Athlete Selector + Session ComboBox */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Athlete card / button */}
            {athlete ? (
              <Paper variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, flex: '1 1 300px', borderRadius: 3 }}>
                <Avatar sx={{ width: 48, height: 48, bgcolor: 'primary.main', fontWeight: 700, fontSize: 20 }}>{athlete.fio.charAt(0)}</Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{athlete.fio}</Typography>
                  <Box sx={{ display: 'flex', gap: 2, mt: 0.3 }}>
                    <Typography variant="caption" color="text.secondary">{athlete.birth_date}</Typography>
                    <Typography variant="caption" color="text.secondary">{athlete.group_name}</Typography>
                  </Box>
                </Box>
                <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => setSelectorOpen(true)}>Сменить</Button>
              </Paper>
            ) : (
              <Button variant="contained" size="large" startIcon={<UserPlus size={20} />} onClick={() => setSelectorOpen(true)} sx={{ borderRadius: 3, px: 6, py: 2 }}>
                Выбрать спортсмена
              </Button>
            )}

            {/* Session ComboBox */}
            {athlete && (
              <FormControl sx={{ flex: '1 1 250px', minWidth: 250 }}>
                <InputLabel>Тестирование</InputLabel>
                <Select value={selectedSessionId || ''} label="Тестирование" onChange={handleSessionChange} disabled={loadingSessions}>
                  {loadingSessions && <MenuItem disabled><CircularProgress size={20} /></MenuItem>}
                  {sessions.map((s) => (
                    <MenuItem key={s.id} value={s.id}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Calendar size={14} style={{ color: '#64748b' }} />
                        {new Date(s.test_date).toLocaleDateString('ru-RU')}
                        {s.comment && <Typography variant="caption" color="text.secondary"> — {s.comment}</Typography>}
                      </Box>
                    </MenuItem>
                  ))}
                  <Divider />
                  <MenuItem value="new"><AddIcon sx={{ mr: 1, fontSize: 20 }} /> Новое тестирование</MenuItem>
                </Select>
              </FormControl>
            )}

            {/* Status messages */}
            {saved && <Chip icon={<CheckCircle size={16} />} label="Сохранено!" color="success" size="small" sx={{ borderRadius: 2, fontWeight: 600 }} />}
          </Box>
        </CardContent>
      </Card>

      {/* Tests — disabled if no session selected */}
      {!hasSession && athlete && (
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          Выберите существующее тестирование или создайте новое, чтобы ввести данные
        </Alert>
      )}

      {/* ─── Dynamometry ─── */}
      <Card sx={{ mb: 4 }}>
        <CardHeader
          title="Тест 1: Максимальная сила"
          subheader="Динамометрия — измерение силы кисти в килограммах"
          avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><Dumbbell size={20} /></Avatar>}
        />
        <CardContent>
          <TableContainer component={Paper} variant="outlined">
            <Table size="medium">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ position: 'sticky', left: 0, bgcolor: 'background.paper', zIndex: 1, fontWeight: 700 }}>Рука</TableCell>
                  {dyn.left.map((_, i) => <TableCell key={i} align="center">Замер {i + 1}</TableCell>)}
                  <TableCell align="center">Мин</TableCell>
                  <TableCell align="center">Макс</TableCell>
                  <TableCell align="center">Среднее</TableCell>
                  <TableCell align="center">Статус</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell sx={{ position: 'sticky', left: 0, bgcolor: 'background.paper', zIndex: 1, fontWeight: 700 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'blue.400' }} />Левая</Box>
                  </TableCell>
                  {dyn.left.map((v, i) => <TableCell key={i} align="center"><MeasurementInput value={v} onChange={(val) => { const n = [...dyn.left]; n[i] = val; setDynField('left', n) }} onRemove={() => { if (dyn.left.length <= 3) return; setDynField('left', dyn.left.filter((_, j) => j !== i)) }} canRemove={dyn.left.length > 3} /></TableCell>)}
                  <TableCell align="center" sx={{ fontWeight: 700 }}>{lStat.min}</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: 'primary.main' }}>{lStat.max}</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>{lStat.avg}</TableCell>
                  <TableCell align="center"><StatusSelect value={dyn.left_status} onChange={(v) => setDynField('left_status', v)} /></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ position: 'sticky', left: 0, bgcolor: 'background.paper', zIndex: 1, fontWeight: 700 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'purple.400' }} />Правая</Box>
                  </TableCell>
                  {dyn.right.map((v, i) => <TableCell key={i} align="center"><MeasurementInput value={v} onChange={(val) => { const n = [...dyn.right]; n[i] = val; setDynField('right', n) }} onRemove={() => { if (dyn.right.length <= 3) return; setDynField('right', dyn.right.filter((_, j) => j !== i)) }} canRemove={dyn.right.length > 3} /></TableCell>)}
                  <TableCell align="center" sx={{ fontWeight: 700 }}>{rStat.min}</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: 'primary.main' }}>{rStat.max}</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>{rStat.avg}</TableCell>
                  <TableCell align="center"><StatusSelect value={dyn.right_status} onChange={(v) => setDynField('right_status', v)} /></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ display: 'flex', gap: 2, mt: 2, alignItems: 'center' }}>
            <Button variant="outlined" size="small" onClick={() => { setDynField('left', [...dyn.left, '']); setDynField('right', [...dyn.right, '']) }}>+1 Замер</Button>
            <Typography variant="caption" color="text.secondary">Замеров: {dyn.left.length} (минимум 3)</Typography>
          </Box>
          <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
            <Table size="small">
              <TableBody>
                <TableRow sx={{ bgcolor: 'primary.50' }}>
                  <TableCell colSpan={dyn.left.length + 1} sx={{ fontWeight: 700, textAlign: 'right' }}>Общие показатели:</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>{oStat.min}</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: 'primary.main' }}>{oStat.max}</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>{oStat.avg}</TableCell>
                  <TableCell align="center"><StatusSelect value={dyn.overall_status} onChange={(v) => setDynField('overall_status', v)} /></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* ─── Differentiation ─── */}
      <Card sx={{ mb: 4 }}>
        <CardHeader title="Тест 2: Дифференцирование движений" subheader="Воспроизведение заданных усилий (кг)" avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><Move size={20} /></Avatar>} />
        <CardContent>
          {['left', 'right'].map((side) => {
            const target = side === 'left' ? diff.left_target : diff.right_target
            const actual = side === 'left' ? diff.left_actual : diff.right_actual
            const err = side === 'left' ? lErr : rErr
            const st = side === 'left' ? diff.left_status : diff.right_status
            const setTarget = (v) => setDiffField(side === 'left' ? 'left_target' : 'right_target', v)
            const setActual = (v) => setDiffField(side === 'left' ? 'left_actual' : 'right_actual', v)
            const setSt = (v) => setDiffField(side === 'left' ? 'left_status' : 'right_status', v)
            const color = side === 'left' ? 'blue.400' : 'purple.400'
            return (
              <Box key={side} sx={{ mb: 4 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color }} />
                  {side === 'left' ? 'Левая рука' : 'Правая рука'}
                </Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
                  <Table>
                    <TableHead><TableRow><TableCell sx={{ width: 70 }} />{target.map((_, i) => <TableCell key={i} align="center">Замер {i + 1}</TableCell>)}<TableCell align="center">Средняя ошибка</TableCell><TableCell align="center">Статус</TableCell></TableRow></TableHead>
                    <TableBody>
                      <TableRow><TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Цель</TableCell>{target.map((v, i) => <TableCell key={i} align="center"><MeasurementInput value={v} onChange={(val) => { const n = [...target]; n[i] = val; setTarget(n) }} onRemove={() => { if (target.length <= 3) return; setTarget(target.filter((_, j) => j !== i)) }} canRemove={target.length > 3} /></TableCell>)}<TableCell align="center" sx={{ fontWeight: 700 }} rowSpan={2}>{err !== null ? `${err}%` : '—'}</TableCell><TableCell rowSpan={2} sx={{ verticalAlign: 'middle' }}><StatusSelect value={st} onChange={setSt} /></TableCell></TableRow>
                      <TableRow><TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Факт</TableCell>{actual.map((v, i) => <TableCell key={i} align="center"><MeasurementInput value={v} onChange={(val) => { const n = [...actual]; n[i] = val; setActual(n) }} onRemove={() => { if (actual.length <= 3) return; setActual(actual.filter((_, j) => j !== i)) }} canRemove={actual.length > 3} /></TableCell>)}</TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Button variant="outlined" size="small" onClick={() => { setTarget([...target, '']); setActual([...actual, '']) }}>+1 Замер</Button>
                  <Typography variant="caption" color="text.secondary">Замеров: {target.length} (минимум 3)</Typography>
                </Box>
              </Box>
            )
          })}
          {lErr !== null && rErr !== null && (
            <Paper variant="outlined" sx={{ p: 3, bgcolor: 'primary.50', textAlign: 'center', borderRadius: 2 }}>
              <Typography variant="body2" color="text.secondary">Общая средняя ошибка: </Typography>
              <Typography variant="h4" color="primary.main" sx={{ fontWeight: 800 }}>{((parseFloat(lErr) + parseFloat(rErr)) / 2).toFixed(1)}%</Typography>
            </Paper>
          )}
        </CardContent>
      </Card>

      {/* ─── Speed-Strength ─── */}
      <Card sx={{ mb: 4 }}>
        <CardHeader title="Тест 3: Скоростно-силовые" subheader="Выпрыгивания (см)" avatar={<Avatar sx={{ bgcolor: 'primary.main' }}><Zap size={20} /></Avatar>} />
        <CardContent>
          <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
            <Table>
              <TableHead><TableRow><TableCell sx={{ fontWeight: 700, minWidth: 140 }}>Тип</TableCell>{ss.withRun.map((_, i) => <TableCell key={i} align="center">{i + 1}</TableCell>)}<TableCell align="center">Мин</TableCell><TableCell align="center">Макс</TableCell><TableCell align="center">Среднее</TableCell><TableCell align="center">Статус</TableCell></TableRow></TableHead>
              <TableBody>
                {[
                  { l: 'С руками (с/р)', c: 'blue.400', a: ss.withRun, sa: (v) => setSsField('withRun', v), st: ss.run_status, ss2: (v) => setSsField('run_status', v), stats: wrS },
                  { l: 'Без рук (б/р)', c: 'purple.400', a: ss.withoutRun, sa: (v) => setSsField('withoutRun', v), st: ss.norun_status, ss2: (v) => setSsField('norun_status', v), stats: worS },
                  { l: 'Из статики', c: 'amber.400', a: ss.staticJ, sa: (v) => setSsField('staticJ', v), st: ss.static_status, ss2: (v) => setSsField('static_status', v), stats: stS },
                ].map((r) => (
                  <TableRow key={r.l}>
                    <TableCell sx={{ fontWeight: 600 }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: r.c }} />{r.l}</Box></TableCell>
                    {r.a.map((v, i) => <TableCell key={i} align="center"><MeasurementInput value={v} onChange={(val) => { const n = [...r.a]; n[i] = val; r.sa(n) }} onRemove={() => { if (r.a.length <= 3) return; r.sa(r.a.filter((_, j) => j !== i)) }} canRemove={r.a.length > 3} /></TableCell>)}
                    <TableCell align="center" sx={{ fontWeight: 700 }}>{r.stats.min}</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700, color: 'primary.main' }}>{r.stats.max}</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>{r.stats.avg}</TableCell>
                    <TableCell align="center"><StatusSelect value={r.st} onChange={r.ss2} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ display: 'flex', gap: 2, mb: 4, alignItems: 'center' }}>
            <Button variant="outlined" size="small" onClick={() => { setSsField('withRun', [...ss.withRun, '']); setSsField('withoutRun', [...ss.withoutRun, '']); setSsField('staticJ', [...ss.staticJ, '']) }}>+1 Замер</Button>
            <Typography variant="caption" color="text.secondary">Замеров: {ss.withRun.length} (мин. 3)</Typography>
          </Box>

          {/* Индексы — вычисляемые */}
          <Paper variant="outlined" sx={{ p: 3, bgcolor: 'amber.50', mb: 4, borderRadius: 2, borderColor: 'amber.200' }}>
            <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', display: 'block', textAlign: 'center', mb: 3, letterSpacing: 1, color: 'text.secondary' }}>Индексы</Typography>
            <Box sx={{ display: 'flex', gap: 3, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Paper sx={{ p: 3, textAlign: 'center', minWidth: 160, flex: 1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Индекс координации</Typography>
                <Typography variant="h4" sx={{ fontWeight: 800, color: wrS.max !== '—' && worS.max !== '—' && worS.max !== 0 ? 'primary.main' : 'text.disabled' }}>
                  {wrS.max !== '—' && worS.max !== '—' && parseFloat(worS.max) !== 0
                    ? ((parseFloat(wrS.max) - parseFloat(worS.max)) / parseFloat(worS.max) * 100).toFixed(1) + '%'
                    : '—'}
                </Typography>
              </Paper>
              <Paper sx={{ p: 3, textAlign: 'center', minWidth: 160, flex: 1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Индекс упругости</Typography>
                <Typography variant="h4" sx={{ fontWeight: 800, color: worS.max !== '—' && stS.max !== '—' && stS.max !== 0 ? 'primary.main' : 'text.disabled' }}>
                  {worS.max !== '—' && stS.max !== '—' && parseFloat(stS.max) !== 0
                    ? ((parseFloat(worS.max) - parseFloat(stS.max)) / parseFloat(stS.max) * 100).toFixed(1) + '%'
                    : '—'}
                </Typography>
              </Paper>
            </Box>
          </Paper>

          {/* Averages */}
          <Paper variant="outlined" sx={{ p: 3, bgcolor: 'grey.50', mb: 4, borderRadius: 2 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', display: 'block', textAlign: 'center', mb: 2, letterSpacing: 1, color: 'text.secondary' }}>Средние показатели</Typography>
            <Box sx={{ display: 'flex', gap: 3, justifyContent: 'center', flexWrap: 'wrap' }}>
              {[{ l: 'С руками', v: wrS.avg }, { l: 'Без рук', v: worS.avg }, { l: 'Из статики', v: stS.avg }].map((x) => (
                <Paper key={x.l} sx={{ p: 3, textAlign: 'center', minWidth: 140, flex: 1 }}><Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>{x.l}</Typography><Typography variant="h4" color="primary.main" sx={{ fontWeight: 800 }}>{x.v}</Typography></Paper>
              ))}
            </Box>
          </Paper>

          {/* Diff movement */}
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'success.main' }} />Дифференцирование движений</Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
            <Table>
              <TableHead><TableRow><TableCell sx={{ width: 70 }} />{ss.dTarget.map((_, i) => <TableCell key={i} align="center">Замер {i + 1}</TableCell>)}<TableCell align="center">Ошибка</TableCell><TableCell align="center">Статус</TableCell></TableRow></TableHead>
              <TableBody>
                <TableRow><TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Цель</TableCell>{ss.dTarget.map((v, i) => <TableCell key={i} align="center"><MeasurementInput value={v} onChange={(val) => { const n = [...ss.dTarget]; n[i] = val; setSsField('dTarget', n) }} onRemove={() => { if (ss.dTarget.length <= 3) return; setSsField('dTarget', ss.dTarget.filter((_, j) => j !== i)) }} canRemove={ss.dTarget.length > 3} /></TableCell>)}<TableCell rowSpan={2} sx={{ verticalAlign: 'middle', fontWeight: 700, textAlign: 'center' }}>{dErr !== null ? `${dErr}%` : '—'}</TableCell><TableCell rowSpan={2} sx={{ verticalAlign: 'middle' }}><StatusSelect value={ss.diff_status} onChange={(v) => setSsField('diff_status', v)} /></TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Факт</TableCell>{ss.dActual.map((v, i) => <TableCell key={i} align="center"><MeasurementInput value={v} onChange={(val) => { const n = [...ss.dActual]; n[i] = val; setSsField('dActual', n) }} onRemove={() => { if (ss.dActual.length <= 3) return; setSsField('dActual', ss.dActual.filter((_, j) => j !== i)) }} canRemove={ss.dActual.length > 3} /></TableCell>)}</TableRow>
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Button variant="outlined" size="small" onClick={() => { setSsField('dTarget', [...ss.dTarget, '']); setSsField('dActual', [...ss.dActual, '']) }}>+1 Замер</Button>
            <Typography variant="caption" color="text.secondary">Замеров: {ss.dTarget.length} (мин. 3)</Typography>
          </Box>
        </CardContent>
      </Card>

      {/* ─── Action Bar ─── */}
      <Paper sx={{ position: 'sticky', bottom: 24, zIndex: 40, p: 2.5, display: 'flex', gap: 2, justifyContent: 'center', bgcolor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderRadius: 3, border: 1, borderColor: 'rgba(255,255,255,0.5)', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}>
        <Button variant="contained" size="large" startIcon={<Save size={20} />} onClick={handleSave} disabled={!hasSession || saving} sx={{ borderRadius: 2 }}>
          {saving ? 'Сохранение...' : (isNew ? 'Создать' : 'Обновить')}
        </Button>
        {selectedSessionId && selectedSessionId !== 'new' && (
          <Button variant="outlined" color="error" size="large" startIcon={<Trash2 size={18} />} onClick={() => setDeleteDialog(true)} sx={{ borderRadius: 2 }}>Удалить</Button>
        )}
      </Paper>

      {/* Delete dialog */}
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>Удалить тестирование?</DialogTitle>
        <DialogContent><Typography>Это действие нельзя отменить. Все данные теста будут удалены.</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setDeleteDialog(false)}>Отмена</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Удалить</Button>
        </DialogActions>
      </Dialog>

      {/* Athlete Selector Modal */}
      <AthleteSelector open={selectorOpen} onClose={() => setSelectorOpen(false)} onSelect={(a) => { setAthlete(a); setSelectedSessionId(null) }} />
    </Container>
  )
}
