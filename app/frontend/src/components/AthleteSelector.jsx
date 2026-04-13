import { useState, useEffect, useCallback } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, List, ListItem, ListItemAvatar, ListItemText,
  ListItemButton, Avatar, Typography, Box, Divider, IconButton,
  RadioGroup, FormControlLabel, Radio, Alert, CircularProgress, Paper,
} from '@mui/material'
import { Add as PlusIcon } from '@mui/icons-material'
import { Search, X, Calendar, MapPin, CheckCircle } from 'lucide-react'
import { getAthletes, createAthlete } from '../services/api'

export default function AthleteSelector({ open, onClose, onSelect }) {
  const [search, setSearch] = useState('')
  const [athletes, setAthletes] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [mode, setMode] = useState('search') // 'search' | 'create'

  // Create form
  const [form, setForm] = useState({ fio: '', birth_date: '', gender: 'M', group_name: '' })
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState(false)

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search.trim().length >= 2) {
        setLoading(true)
        getAthletes(search).then((data) => {
          setAthletes(data)
          setLoading(false)
        }).catch(() => setLoading(false))
      } else {
        setAthletes([])
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const handleSelect = (athlete) => {
    setSelectedId(athlete.id)
    onSelect(athlete)
    onClose()
  }

  const handleCreate = async () => {
    if (!form.fio.trim() || !form.birth_date || !form.group_name.trim()) {
      setCreateError('Заполните все обязательные поля')
      return
    }
    setCreateError('')
    setCreating(true)
    try {
      const result = await createAthlete(form)
      const newAthlete = { id: result.id, ...form }
      setSelectedId(newAthlete.id)
      onSelect(newAthlete)
      setCreated(true)
      setCreating(false)
      setTimeout(() => {
        onClose()
        setCreated(false)
        setMode('search')
        setForm({ fio: '', birth_date: '', gender: 'M', group_name: '' })
      }, 800)
    } catch (e) {
      setCreateError('Ошибка при создании спортсмена')
      setCreating(false)
    }
  }

  const handleClose = () => {
    setSearch('')
    setAthletes([])
    setSelectedId(null)
    setMode('search')
    setForm({ fio: '', birth_date: '', gender: 'M', group_name: '' })
    setCreateError('')
    setCreated(false)
    onClose()
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {mode === 'search' ? 'Выбор спортсмена' : 'Новый спортсмен'}
        <IconButton size="small" onClick={handleClose} sx={{ color: 'text.secondary' }}>
          <X size={20} />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {created ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <CheckCircle size={56} style={{ color: '#10b981', margin: '0 auto 16px' }} />
            <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.main' }}>
              Спортсмен добавлен
            </Typography>
          </Box>
        ) : mode === 'search' ? (
          <>
            <TextField
              fullWidth
              placeholder="Начните вводить ФИО..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: <Search size={18} style={{ color: '#64748b', marginRight: 8 }} />,
              }}
              sx={{ mb: 2 }}
            />

            {loading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress size={28} />
              </Box>
            )}

            {!loading && athletes.length > 0 && (
              <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
                <List disablePadding>
                  {athletes.map((a) => (
                    <ListItemButton
                      key={a.id}
                      selected={selectedId === a.id}
                      onClick={() => handleSelect(a)}
                      sx={{ borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 'none' }, py: 1.5 }}
                    >
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: 'primary.main', fontWeight: 700, fontSize: 16 }}>
                          {a.fio.charAt(0)}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={<Typography sx={{ fontWeight: 600, fontSize: '0.9375rem' }}>{a.fio}</Typography>}
                        secondary={
                          <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                              <Calendar size={11} />{a.birth_date}
                            </Typography>
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                              <MapPin size={11} />{a.group_name}
                            </Typography>
                          </Box>
                        }
                      />
                      {selectedId === a.id && <CheckCircle size={18} style={{ color: '#10b981' }} />}
                    </ListItemButton>
                  ))}
                </List>
              </Paper>
            )}

            {!loading && search.trim().length >= 2 && athletes.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="text.secondary">Ничего не найдено</Typography>
              </Box>
            )}

            <Divider sx={{ my: 2 }} />

            <Button
              fullWidth
              variant="outlined"
              startIcon={<PlusIcon />}
              onClick={() => setMode('create')}
              sx={{ borderRadius: 2 }}
            >
              Добавить нового спортсмена
            </Button>
          </>
        ) : (
          <>
            {createError && <Alert severity="error" sx={{ mb: 2 }}>{createError}</Alert>}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <TextField
                fullWidth
                label="ФИО *"
                value={form.fio}
                onChange={(e) => setForm({ ...form, fio: e.target.value })}
                placeholder="Иванов Иван Иванович"
              />
              <TextField
                fullWidth
                label="Дата рождения *"
                type="date"
                value={form.birth_date}
                onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Пол</Typography>
                <RadioGroup row value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <FormControlLabel value="M" control={<Radio />} label="Мужской" />
                  <FormControlLabel value="F" control={<Radio />} label="Женский" />
                </RadioGroup>
              </Box>
              <TextField
                fullWidth
                label="Спортивная группа *"
                value={form.group_name}
                onChange={(e) => setForm({ ...form, group_name: e.target.value })}
                placeholder="ГП-1"
              />
            </Box>
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
        {mode === 'create' && (
          <>
            <Button onClick={() => setMode('search')} disabled={creating}>Назад</Button>
            <Button onClick={handleCreate} variant="contained" disabled={creating} sx={{ borderRadius: 2 }}>
              {creating ? 'Создание...' : 'Создать'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  )
}
