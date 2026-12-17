import { createTheme } from '@mui/material/styles'

const theme = createTheme({
  palette: {
    mode: 'light',
    primary:   { main: '#1976d2' },
    secondary: { main: '#dc004e' },
    background:{ default: '#f4f6f8', paper: '#ffffff' },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
  },
  components: {
    MuiButton:   { styleOverrides: { root: { textTransform: 'none', borderRadius: 8 } } },
    // La etiqueta del primer campo quedaba cortada bajo el titulo del cuadro
    MuiDialogContent: { styleOverrides: { root: { paddingTop: '16px !important' } } },
    MuiCard:     { styleOverrides: { root: { borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,.08)' } } },
    MuiTableRow: { styleOverrides: { root: { '&:hover': { backgroundColor: 'rgba(25,118,210,.04)' } } } },
  },
  shape: { borderRadius: 8 },
})

export default theme
