import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Box, Card, CardContent, Typography, TextField, Button,
  CircularProgress, Alert, InputAdornment, IconButton
} from '@mui/material'
import { Visibility, VisibilityOff, Warehouse } from '@mui/icons-material'
import { useAuth } from '../../context/AuthContext'
import { authApi } from '../../api/auth'

export default function LoginPage() {
  const [alias, setAlias] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string })?.from ?? '/'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!alias || !password) return
    setLoading(true); setError('')
    try {
      const { data } = await authApi.login({ alias, password })
      // Set token so the /auth/me call is authenticated
      localStorage.setItem('token', data.token)
      const { data: me } = await authApi.me()
      login(data.token, me)
      navigate(from, { replace: true })
    } catch (err: unknown) {
      localStorage.removeItem('token')
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? 'Credenciales incorrectas')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex', bgcolor: '#0d1b2a',
      backgroundImage: 'radial-gradient(ellipse at 20% 50%, rgba(25,118,210,.15) 0%, transparent 60%)',
    }}>
      {/* Left panel */}
      <Box sx={{ display: { xs: 'none', md: 'flex' }, flex: 1, flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center', p: 6, color: 'white' }}>
        <Warehouse sx={{ fontSize: 80, color: '#90caf9', mb: 3 }}/>
        <Typography variant="h3" fontWeight={700} sx={{ mb: 2, textAlign: 'center' }}>
          Sistema de Almacén
        </Typography>
        <Typography variant="h6" sx={{ opacity: 0.7, textAlign: 'center', maxWidth: 400 }}>
          Gestión integral de inventario, solicitudes, compras y maquinaria
        </Typography>
      </Box>

      {/* Right panel */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center',
        flex: { xs: 1, md: 'none' }, width: { md: 440 }, p: 3, bgcolor: 'white', borderRadius: { md: '24px 0 0 24px' } }}>
        <Card elevation={0} sx={{ width: '100%', maxWidth: 380 }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" fontWeight={700} sx={{ mb: 0.5 }}>Bienvenido</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
              Ingresa tus credenciales para continuar
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField label="Usuario (alias)" value={alias} onChange={e => setAlias(e.target.value)}
                fullWidth autoComplete="username" disabled={loading}/>
              <TextField label="Contraseña" type={showPass ? 'text' : 'password'}
                value={password} onChange={e => setPassword(e.target.value)}
                fullWidth autoComplete="current-password" disabled={loading}
                InputProps={{ endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPass(s => !s)} edge="end">
                      {showPass ? <VisibilityOff/> : <Visibility/>}
                    </IconButton>
                  </InputAdornment>
                )}}/>
              <Button type="submit" variant="contained" fullWidth size="large"
                disabled={loading || !alias || !password} sx={{ mt: 1, py: 1.5 }}>
                {loading ? <CircularProgress size={22} color="inherit"/> : 'Ingresar'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Box>
  )
}
