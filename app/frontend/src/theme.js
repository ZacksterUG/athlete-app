import { createTheme } from '@mui/material/styles'

const theme = createTheme({
  palette: {
    primary: { main: '#2563eb' },
    success: { main: '#10b981' },
    warning: { main: '#f59e0b' },
    error: { main: '#ef4444' },
    background: { default: '#f8fafc' },
  },
  typography: {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    subtitle1: { fontWeight: 500 },
    button: { fontWeight: 600, textTransform: 'none', fontSize: '0.9375rem' },
  },
  shape: { borderRadius: 16 },
  spacing: 8,
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
          border: 'none',
        },
      },
    },
    MuiCardContent: {
      styleOverrides: { root: { padding: 32, '&:last-child': { paddingBottom: 32 } } },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: { padding: '24px 32px 20px' },
        title: { fontSize: '1.25rem', fontWeight: 700 },
        subheader: { fontSize: '0.875rem', marginTop: 4 },
      },
    },
    MuiTextField: {
      styleOverrides: { root: { '& .MuiOutlinedInput-root': { borderRadius: 12 } } },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 12, padding: '10px 24px', boxShadow: 'none' },
        contained: { boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 700, fontSize: '0.8125rem', textTransform: 'uppercase', letterSpacing: '0.05em' },
        body: { fontSize: '0.9375rem' },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600, fontSize: '0.8125rem' } },
    },
    MuiTableContainer: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
  },
})

export default theme
