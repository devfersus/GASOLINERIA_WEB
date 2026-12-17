$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── App.tsx + Router ─────────────────────────────────────────────────────────
W 'App.tsx' @'
import { Navigate, Route, Routes } from 'react-router-dom'
import { CircularProgress, Box } from '@mui/material'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import LoginPage from './pages/Auth/LoginPage'
import DashboardPage from './pages/Dashboard/DashboardPage'
import ProductosPage from './pages/Catalogo/ProductosPage'
import CategoriasPage from './pages/Catalogo/CategoriasPage'
import StockPage from './pages/Inventario/StockPage'
import EntradasPage from './pages/Inventario/EntradasPage'
import MovimientosPage from './pages/Inventario/MovimientosPage'
import SolicitudesPage from './pages/Almacen/SolicitudesPage'
import SalidasPage from './pages/Almacen/SalidasPage'
import RequerimientosPage from './pages/Compras/RequerimientosPage'
import OrdenesCompraPage from './pages/Compras/OrdenesCompraPage'
import TrabajadoresPage from './pages/Personas/TrabajadoresPage'
import CarpetasPage from './pages/Personas/CarpetasPage'
import ProveedoresPage from './pages/Personas/ProveedoresPage'
import EquiposPage from './pages/Maquinaria/EquiposPage'
import MantenimientosPage from './pages/Maquinaria/MantenimientosPage'
import CombustiblePage from './pages/Combustible/CombustiblePage'
import UsuariosPage from './pages/Seguridad/UsuariosPage'
import PerfilesPage from './pages/Seguridad/PerfilesPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <Box sx={{ display:'flex', justifyContent:'center', alignItems:'center', height:'100vh' }}><CircularProgress/></Box>
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace/>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage/>}/>
      <Route path="/" element={<RequireAuth><Layout/></RequireAuth>}>
        <Route index element={<DashboardPage/>}/>
        <Route path="catalogo">
          <Route path="productos" element={<ProductosPage/>}/>
          <Route path="categorias" element={<CategoriasPage/>}/>
        </Route>
        <Route path="inventario">
          <Route path="stock" element={<StockPage/>}/>
          <Route path="entradas" element={<EntradasPage/>}/>
          <Route path="movimientos" element={<MovimientosPage/>}/>
        </Route>
        <Route path="almacen">
          <Route path="solicitudes" element={<SolicitudesPage/>}/>
          <Route path="salidas" element={<SalidasPage/>}/>
        </Route>
        <Route path="compras">
          <Route path="requerimientos" element={<RequerimientosPage/>}/>
          <Route path="ordenes" element={<OrdenesCompraPage/>}/>
        </Route>
        <Route path="personas">
          <Route path="trabajadores" element={<TrabajadoresPage/>}/>
          <Route path="carpetas" element={<CarpetasPage/>}/>
          <Route path="proveedores" element={<ProveedoresPage/>}/>
        </Route>
        <Route path="maquinaria">
          <Route path="equipos" element={<EquiposPage/>}/>
          <Route path="mantenimientos" element={<MantenimientosPage/>}/>
        </Route>
        <Route path="combustible" element={<CombustiblePage/>}/>
        <Route path="seguridad">
          <Route path="usuarios" element={<UsuariosPage/>}/>
          <Route path="perfiles" element={<PerfilesPage/>}/>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Routes>
  )
}
'@

# ─── LoginPage ────────────────────────────────────────────────────────────────
W 'pages\Auth\LoginPage.tsx' @'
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
      login(data.token, { id: 0, alias: data.alias, perfilId: data.perfilId, rolFuncional: data.rolFuncional })
      navigate(from, { replace: true })
    } catch (err: unknown) {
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
'@

# ─── DashboardPage ────────────────────────────────────────────────────────────
W 'pages\Dashboard\DashboardPage.tsx' @'
import { useState, useEffect } from 'react'
import { Grid, Card, CardContent, Typography, Box, Chip, List,
  ListItem, ListItemText, Divider, Alert } from '@mui/material'
import { Inventory2, Warning, PendingActions, LocalGasStation } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import KpiCard from '../../components/KpiCard'
import PageHeader from '../../components/PageHeader'
import { inventarioApi } from '../../api/inventario'
import { almacenApi } from '../../api/almacen'
import { combustibleApi } from '../../api/combustible'
import type { EstadoTanque } from '../../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stockBajo, setStockBajo] = useState(0)
  const [agotados, setAgotados] = useState(0)
  const [solicitudesPend, setSolicitudesPend] = useState(0)
  const [tanques, setTanques] = useState<EstadoTanque[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [bajo, agot, sols, tanks] = await Promise.allSettled([
          inventarioApi.listarStock(1, 1, undefined, true),
          inventarioApi.listarStock(1, 1, undefined, false, true),
          almacenApi.listarSolicitudes(1, 1, 'PENDIENTE'),
          combustibleApi.estadoTanques(),
        ])
        if (bajo.status === 'fulfilled')  setStockBajo(bajo.value.data.total)
        if (agot.status === 'fulfilled')  setAgotados(agot.value.data.total)
        if (sols.status === 'fulfilled')  setSolicitudesPend(sols.value.data.total)
        if (tanks.status === 'fulfilled') setTanques(tanks.value.data)
      } finally { setLoading(false) }
    }
    load()
  }, [])

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Resumen del estado del almacén"/>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Stock bajo mínimo" value={stockBajo} icon={<Warning/>} color="#ed6c02" loading={loading}
            subtitle="Productos por reponer"/>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Productos agotados" value={agotados} icon={<Inventory2/>} color="#d32f2f" loading={loading}
            subtitle="Sin stock disponible"/>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Solicitudes pendientes" value={solicitudesPend} icon={<PendingActions/>} color="#1976d2" loading={loading}
            subtitle="Esperan aprobación"/>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Tanques activos" value={tanques.length} icon={<LocalGasStation/>} color="#2e7d32" loading={loading}
            subtitle="Monitoreo combustible"/>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        {/* Accesos rápidos */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Accesos rápidos</Typography>
              <Grid container spacing={1}>
                {[
                  { label: 'Ver stock', path: '/inventario/stock', color: '#1976d2' },
                  { label: 'Solicitudes', path: '/almacen/solicitudes', color: '#7b1fa2' },
                  { label: 'Registrar entrada', path: '/inventario/entradas', color: '#2e7d32' },
                  { label: 'Requerimientos', path: '/compras/requerimientos', color: '#e65100' },
                  { label: 'Maquinaria', path: '/maquinaria/equipos', color: '#01579b' },
                  { label: 'Combustible', path: '/combustible', color: '#558b2f' },
                ].map(a => (
                  <Grid item xs={6} key={a.path}>
                    <Box onClick={() => navigate(a.path)} sx={{
                      p: 1.5, borderRadius: 2, cursor: 'pointer', textAlign: 'center',
                      bgcolor: `${a.color}12`, border: `1px solid ${a.color}30`,
                      '&:hover': { bgcolor: `${a.color}22` }, transition: 'background .2s'
                    }}>
                      <Typography variant="body2" fontWeight={600} sx={{ color: a.color }}>{a.label}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Estado tanques */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Estado de combustible</Typography>
              {tanques.length === 0 && !loading && <Alert severity="info">No hay tanques configurados</Alert>}
              <List dense disablePadding>
                {tanques.map((t, i) => (
                  <>
                    {i > 0 && <Divider key={`d${i}`}/>}
                    <ListItem key={t.tanqueId} disablePadding sx={{ py: 1 }}>
                      <ListItemText
                        primary={t.nombre}
                        secondary={`${t.stockActual.toFixed(1)} / ${t.capacidadTotal.toFixed(1)} gal`}/>
                      <Box sx={{ ml: 2, minWidth: 100 }}>
                        <Box sx={{ height: 8, bgcolor: '#e0e0e0', borderRadius: 4, overflow: 'hidden' }}>
                          <Box sx={{ height: '100%', width: `${t.porcentajeOcupado}%`,
                            bgcolor: t.porcentajeOcupado < 20 ? '#d32f2f' : t.porcentajeOcupado < 50 ? '#ed6c02' : '#2e7d32',
                            borderRadius: 4, transition: 'width .3s' }}/>
                        </Box>
                        <Typography variant="caption" color="text.secondary">{t.porcentajeOcupado}%</Typography>
                      </Box>
                    </ListItem>
                  </>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  )
}
'@

Write-Host "Auth + Dashboard done"
