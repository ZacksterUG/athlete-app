import { Routes, Route, Navigate } from 'react-router-dom'
import { Box } from '@mui/material'
import Header from './components/layout/Header'
import InputPage from './pages/InputPage'
import ChartsPage from './pages/ChartsPage'

export default function App() {
  return (
    <Box sx={{ minHeight: '100vh', pb: 4 }}>
      <Header />
      <Routes>
        <Route path="/input" element={<InputPage />} />
        <Route path="/charts" element={<ChartsPage />} />
        <Route path="*" element={<Navigate to="/input" replace />} />
      </Routes>
    </Box>
  )
}
