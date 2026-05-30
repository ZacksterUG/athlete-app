import { useLocation, Link as RouterLink } from 'react-router-dom'
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Container,
  Box,
  Avatar,
} from '@mui/material'
import { Activity, SquarePen, BarChart3, FileText } from 'lucide-react'

export default function Header() {
  const location = useLocation()

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid',
        borderColor: 'rgba(255,255,255,0.5)',
      }}
    >
      <Container maxWidth="xl">
        <Toolbar disableGutters sx={{ gap: { xs: 2, sm: 4 }, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
            <Avatar
              sx={{
                width: 48,
                height: 48,
                bgcolor: 'primary.main',
                background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
                boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
              }}
            >
              <Activity size={22} />
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                Модуль оценки параметров спортсменов
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                РЦСП Челябинской области
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              component={RouterLink}
              to="/input"
              variant={location.pathname === '/input' ? 'contained' : 'text'}
              startIcon={<SquarePen size={18} />}
              sx={{
                color: location.pathname === '/input' ? '#fff' : 'text.secondary',
                '&:hover': {
                  bgcolor: location.pathname === '/input' ? 'primary.dark' : 'action.hover',
                },
              }}
            >
              Ввод показателей
            </Button>
            <Button
              component={RouterLink}
              to="/charts"
              variant={location.pathname === '/charts' ? 'contained' : 'text'}
              startIcon={<BarChart3 size={18} />}
              sx={{
                color: location.pathname === '/charts' ? '#fff' : 'text.secondary',
                '&:hover': {
                  bgcolor: location.pathname === '/charts' ? 'primary.dark' : 'action.hover',
                },
              }}
            >
              Графики
            </Button>
            <Button
              component={RouterLink}
              to="/report"
              variant={location.pathname === '/report' ? 'contained' : 'text'}
              startIcon={<FileText size={18} />}
              sx={{
                color: location.pathname === '/report' ? '#fff' : 'text.secondary',
                '&:hover': {
                  bgcolor: location.pathname === '/report' ? 'primary.dark' : 'action.hover',
                },
              }}
            >
              Отчёт
            </Button>
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  )
}
