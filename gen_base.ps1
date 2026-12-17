$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── types ───────────────────────────────────────────────────────────────────
W 'types\index.ts' @'
// ── Auth ──────────────────────────────────────────────────────────────────────
export interface LoginRequest { alias: string; password: string }
export interface LoginResponse { token: string; alias: string; perfilId: number; rolFuncional: string }
export interface UsuarioActual { id: number; alias: string; perfilId: number; rolFuncional: string }

// ── Shared ────────────────────────────────────────────────────────────────────
export interface PagedResult<T> { items: T[]; total: number; page: number; pageSize: number }

// ── Catálogo ──────────────────────────────────────────────────────────────────
export interface Producto {
  id: number; codigo: string; nombre: string; descripcion?: string
  categoriaId?: number; categoriaNombre?: string
  unidadMedidaId?: number; unidadMedida?: string
  marcaId?: number; marca?: string
  controlStock: boolean; stockMinimo: number; activo: boolean
  precio?: number
}
export interface Categoria { id: number; nombre: string; ambienteId?: number; subcategorias?: Categoria[] }
export interface UnidadMedida { id: number; nombre: string; simbolo: string }
export interface Marca { id: number; nombre: string }

// ── Inventario ────────────────────────────────────────────────────────────────
export interface StockItem {
  productoId: number; codigo: string; nombre: string; unidadMedida: string
  stock: number; stockMinimo: number; controlStock: boolean; bajoStock: boolean
}
export interface MovimientoStock {
  id: number; tipo: string; cantidad: number; costoUnitario: number
  referencia?: string; observacion?: string; fecha: string; usuarioId: number
}

// ── Personas ──────────────────────────────────────────────────────────────────
export interface Trabajador { id: number; nombre: string; cargo?: string; carpetaId?: number; carpetaNombre?: string }
export interface Carpeta { id: number; nombre: string; descripcion?: string }
export interface Proveedor { id: number; nombre: string; ruc?: string; contacto?: string }

// ── Almacén ───────────────────────────────────────────────────────────────────
export type EstadoSolicitud = 'PENDIENTE' | 'ACEPTADO' | 'APROBADO' | 'ENTREGADO' | 'DEVUELTO' | 'RECHAZADO' | 'ANULADO'
export interface SolicitudResumen {
  id: number; estado: EstadoSolicitud; carpetaId: number; nombreCarpeta?: string
  trabajadorId: number; nombreTrabajador?: string; fechaCreacion: string
}
export interface DetalleSolicitud { id: number; productoId: number; cantidad: number; observacion?: string }

export interface Salida {
  id: number; carpetaId: number; trabajadorId: number; solicitudId?: number
  estado: 'ACTIVA' | 'ANULADA'; observacion?: string; fechaSalida: string; usuarioId: number
}

// ── Compras ───────────────────────────────────────────────────────────────────
export interface Requerimiento {
  id: number; solicitanteId: number; estado: 'PENDIENTE' | 'APROBADO' | 'ANULADO'
  observacion?: string; fechaCreacion: string
}
export interface Compra {
  id: number; proveedorId: number; requerimientoId?: number; numeroFactura?: string
  estado: 'ACTIVA' | 'ANULADA'; fechaCompra: string
}

// ── Maquinaria ────────────────────────────────────────────────────────────────
export interface Equipo {
  id: number; codigo: string; nombre: string; clase?: string; tipo?: string
  medidaControl: string; lecturaActual: number; intervaloMantenimiento: number
}
export interface Mantenimiento {
  id: number; equipoId: number; lecturaAlMantener: number
  descripcion?: string; fechaRealizacion: string
}

// ── Combustible ───────────────────────────────────────────────────────────────
export interface EstadoTanque {
  tanqueId: number; nombre: string; productoId: number
  capacidadTotal: number; stockActual: number; porcentajeOcupado: number
}
export interface Abastecimiento {
  id: number; equipoId: number; productoId: number; galones: number
  horasTrabajadas: number; fechaAbastecimiento: string
}

// ── Seguridad ─────────────────────────────────────────────────────────────────
export interface Usuario { id: number; alias: string; perfilId: number; perfilNombre?: string; activo: boolean }
export interface Perfil { id: number; nombre: string; descripcion?: string }
'@

# ─── api/client.ts ────────────────────────────────────────────────────────────
W 'api\client.ts' @'
import axios from 'axios'

const api = axios.create({ baseURL: '/api/v1' })

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
'@

# ─── api services ─────────────────────────────────────────────────────────────
W 'api\auth.ts' @'
import api from './client'
import type { LoginRequest, LoginResponse, UsuarioActual } from '../types'

export const authApi = {
  login: (data: LoginRequest) => api.post<LoginResponse>('/auth/login', data),
  me: () => api.get<UsuarioActual>('/auth/me'),
}
'@

W 'api\catalogo.ts' @'
import api from './client'
import type { Producto, Categoria, UnidadMedida, Marca, PagedResult } from '../types'

export const catalogoApi = {
  listarProductos: (page = 1, pageSize = 20, buscar?: string) =>
    api.get<PagedResult<Producto>>('/productos', { params: { page, pageSize, buscar } }),
  crearProducto: (data: Partial<Producto>) => api.post('/productos', data),
  listarCategorias: () => api.get<Categoria[]>('/catalogos/categorias'),
  listarUnidades: () => api.get<UnidadMedida[]>('/catalogos/unidades'),
  listarMarcas: () => api.get<Marca[]>('/catalogos/marcas'),
}
'@

W 'api\inventario.ts' @'
import api from './client'
import type { StockItem, MovimientoStock, PagedResult } from '../types'

export const inventarioApi = {
  listarStock: (p = 1, ps = 20, buscar?: string, bajoStock?: boolean, agotados?: boolean) =>
    api.get<PagedResult<StockItem>>('/inventario/stock', { params: { page: p, pageSize: ps, buscar, bajosDeStock: bajoStock, agotados } }),
  listarMovimientos: (productoId: number, limite = 50) =>
    api.get<MovimientoStock[]>(`/inventario/movimientos/${productoId}`, { params: { limite } }),
  registrarEntrada: (data: { productoId: number; cantidad: number; costoUnitario: number; numeroGuia?: string; observacion?: string; usuarioId: number }) =>
    api.post('/inventario/entradas', data),
  ajustarStock: (data: { productoId: number; nuevaCantidad: number; observacion?: string; usuarioId: number }) =>
    api.post('/inventario/ajustes', data),
}
'@

W 'api\almacen.ts' @'
import api from './client'
import type { SolicitudResumen, Salida, PagedResult, EstadoSolicitud } from '../types'

export const almacenApi = {
  listarSolicitudes: (page = 1, pageSize = 20, estado?: EstadoSolicitud) =>
    api.get<PagedResult<SolicitudResumen>>('/solicitudes', { params: { page, pageSize, estado } }),
  crearSolicitud: (data: object) => api.post('/solicitudes', data),
  transicionarSolicitud: (id: number, accion: string) =>
    api.post(`/solicitudes/${id}/transicion`, { accion }),
  registrarSalida: (data: object) => api.post('/salidas', data),
  anularSalida: (id: number) => api.delete(`/salidas/${id}`),
}
'@

W 'api\compras.ts' @'
import api from './client'

export const comprasApi = {
  crearRequerimiento: (data: object) => api.post('/requerimientos', data),
  aprobarRequerimiento: (id: number) => api.post(`/requerimientos/${id}/aprobar`),
  registrarCompra: (data: object) => api.post('/compras', data),
}
'@

W 'api\maquinaria.ts' @'
import api from './client'
import type { Equipo, Mantenimiento } from '../types'

export const maquinariaApi = {
  listarEquipos: () => api.get<Equipo[]>('/equipos'),
  crearEquipo: (data: object) => api.post('/equipos', data),
  registrarMantenimiento: (data: object) => api.post('/mantenimientos', data),
}
'@

W 'api\combustible.ts' @'
import api from './client'
import type { EstadoTanque } from '../types'

export const combustibleApi = {
  estadoTanques: () => api.get<EstadoTanque[]>('/combustible/tanques'),
  registrarAbastecimiento: (data: object) => api.post('/combustible/abastecimientos', data),
}
'@

W 'api\personas.ts' @'
import api from './client'
import type { Trabajador, Carpeta, Proveedor } from '../types'

export const personasApi = {
  listarTrabajadores: () => api.get<Trabajador[]>('/personas/trabajadores'),
  crearTrabajador: (data: object) => api.post('/personas/trabajadores', data),
  listarCarpetas: () => api.get<Carpeta[]>('/personas/carpetas'),
  crearCarpeta: (data: object) => api.post('/personas/carpetas', data),
  listarProveedores: () => api.get<Proveedor[]>('/personas/proveedores'),
}
'@

W 'api\seguridad.ts' @'
import api from './client'
import type { Usuario, Perfil } from '../types'

export const seguridadApi = {
  listarUsuarios: () => api.get<Usuario[]>('/seguridad/usuarios'),
  crearUsuario: (data: object) => api.post('/seguridad/usuarios', data),
  listarPerfiles: () => api.get<Perfil[]>('/seguridad/perfiles'),
}
'@

# ─── context/AuthContext.tsx ──────────────────────────────────────────────────
W 'context\AuthContext.tsx' @'
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { UsuarioActual } from '../types'
import { authApi } from '../api/auth'

interface AuthState {
  user: UsuarioActual | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
}

interface AuthActions {
  login: (token: string, user: UsuarioActual) => void
  logout: () => void
}

const AuthContext = createContext<AuthState & AuthActions>({} as AuthState & AuthActions)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null, token: localStorage.getItem('token'), isAuthenticated: false, loading: true
  })

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) { setState(s => ({ ...s, loading: false })); return }
    authApi.me()
      .then(r => setState({ user: r.data, token, isAuthenticated: true, loading: false }))
      .catch(() => { localStorage.removeItem('token'); setState({ user: null, token: null, isAuthenticated: false, loading: false }) })
  }, [])

  const login = useCallback((token: string, user: UsuarioActual) => {
    localStorage.setItem('token', token)
    setState({ user, token, isAuthenticated: true, loading: false })
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setState({ user: null, token: null, isAuthenticated: false, loading: false })
  }, [])

  return <AuthContext.Provider value={{ ...state, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
'@

# ─── theme.ts ─────────────────────────────────────────────────────────────────
W 'theme.ts' @'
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
    MuiCard:     { styleOverrides: { root: { borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,.08)' } } },
    MuiTableRow: { styleOverrides: { root: { '&:hover': { backgroundColor: 'rgba(25,118,210,.04)' } } } },
  },
  shape: { borderRadius: 8 },
})

export default theme
'@

# ─── components/Layout.tsx ────────────────────────────────────────────────────
W 'components\Layout.tsx' @'
import React, { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  Box, Drawer, AppBar, Toolbar, Typography, IconButton, List, ListItemButton,
  ListItemIcon, ListItemText, Divider, Avatar, Menu, MenuItem, Tooltip,
  Collapse, useTheme, useMediaQuery, Chip
} from '@mui/material'
import {
  Menu as MenuIcon, Inventory2, Category, People, Warehouse, ShoppingCart,
  Build, LocalGasStation, Security, Dashboard, ExpandLess, ExpandMore,
  AccountCircle, Logout, ChevronLeft
} from '@mui/icons-material'
import { useAuth } from '../context/AuthContext'

const DRAWER_WIDTH = 240

const NAV_ITEMS = [
  { label: 'Dashboard',   icon: <Dashboard/>,        path: '/' },
  { label: 'Catálogo',    icon: <Category/>,          path: '/catalogo',   children: [
    { label: 'Productos', path: '/catalogo/productos' },
    { label: 'Categorías', path: '/catalogo/categorias' },
  ]},
  { label: 'Inventario',  icon: <Inventory2/>,        path: '/inventario', children: [
    { label: 'Stock',       path: '/inventario/stock' },
    { label: 'Entradas',    path: '/inventario/entradas' },
    { label: 'Movimientos', path: '/inventario/movimientos' },
  ]},
  { label: 'Almacén',     icon: <Warehouse/>,         path: '/almacen',    children: [
    { label: 'Solicitudes', path: '/almacen/solicitudes' },
    { label: 'Salidas',     path: '/almacen/salidas' },
  ]},
  { label: 'Compras',     icon: <ShoppingCart/>,      path: '/compras',    children: [
    { label: 'Requerimientos', path: '/compras/requerimientos' },
    { label: 'Órdenes',        path: '/compras/ordenes' },
  ]},
  { label: 'Personas',    icon: <People/>,            path: '/personas',   children: [
    { label: 'Trabajadores', path: '/personas/trabajadores' },
    { label: 'Carpetas',     path: '/personas/carpetas' },
    { label: 'Proveedores',  path: '/personas/proveedores' },
  ]},
  { label: 'Maquinaria',  icon: <Build/>,             path: '/maquinaria', children: [
    { label: 'Equipos',         path: '/maquinaria/equipos' },
    { label: 'Mantenimientos',  path: '/maquinaria/mantenimientos' },
  ]},
  { label: 'Combustible', icon: <LocalGasStation/>,   path: '/combustible' },
  { label: 'Seguridad',   icon: <Security/>,          path: '/seguridad',  children: [
    { label: 'Usuarios', path: '/seguridad/usuarios' },
    { label: 'Perfiles', path: '/seguridad/perfiles' },
  ]},
]

export default function Layout() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const [open, setOpen] = useState(!isMobile)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const toggleExpand = (label: string) =>
    setExpanded(prev => (prev === label ? null : label))

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#1a237e', color: 'white' }}>
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        <Typography variant="h6" sx={{ color: 'white', fontWeight: 700, fontSize: 16 }}>
          🏭 Almacén
        </Typography>
        {!isMobile && (
          <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: 'rgba(255,255,255,.7)' }}>
            <ChevronLeft/>
          </IconButton>
        )}
      </Toolbar>
      <Divider sx={{ borderColor: 'rgba(255,255,255,.12)' }}/>
      <List dense sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        {NAV_ITEMS.map(item => (
          <React.Fragment key={item.label}>
            <ListItemButton
              onClick={() => item.children ? toggleExpand(item.label) : navigate(item.path)}
              selected={isActive(item.path)}
              sx={{
                borderRadius: 1, mx: 1, mb: 0.5,
                color: 'rgba(255,255,255,.85)',
                '&.Mui-selected': { bgcolor: 'rgba(255,255,255,.18)', color: 'white' },
                '&:hover': { bgcolor: 'rgba(255,255,255,.1)' },
              }}>
              <ListItemIcon sx={{ color: 'inherit', minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 13 }}/>
              {item.children && (expanded === item.label ? <ExpandLess fontSize="small"/> : <ExpandMore fontSize="small"/>)}
            </ListItemButton>
            {item.children && (
              <Collapse in={expanded === item.label}>
                <List dense disablePadding>
                  {item.children.map(child => (
                    <ListItemButton key={child.path} onClick={() => navigate(child.path)}
                      selected={location.pathname === child.path}
                      sx={{ pl: 5.5, color: 'rgba(255,255,255,.75)', borderRadius: 1, mx: 1, mb: 0.25,
                        '&.Mui-selected': { bgcolor: 'rgba(255,255,255,.12)', color: 'white' },
                        '&:hover': { bgcolor: 'rgba(255,255,255,.08)' } }}>
                      <ListItemText primary={child.label} primaryTypographyProps={{ fontSize: 12 }}/>
                    </ListItemButton>
                  ))}
                </List>
              </Collapse>
            )}
          </React.Fragment>
        ))}
      </List>
      <Divider sx={{ borderColor: 'rgba(255,255,255,.12)' }}/>
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Avatar sx={{ width: 32, height: 32, bgcolor: 'rgba(255,255,255,.2)', fontSize: 13 }}>
          {user?.alias?.[0]?.toUpperCase() ?? 'U'}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ color: 'white', fontWeight: 600, fontSize: 12, noWrap: true }}>{user?.alias}</Typography>
          <Chip label={user?.rolFuncional ?? 'Usuario'} size="small"
            sx={{ height: 16, fontSize: 10, bgcolor: 'rgba(255,255,255,.2)', color: 'white', mt: 0.25 }}/>
        </Box>
        <Tooltip title="Cerrar sesión">
          <IconButton size="small" onClick={logout} sx={{ color: 'rgba(255,255,255,.7)' }}><Logout fontSize="small"/></IconButton>
        </Tooltip>
      </Box>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* AppBar (mobile) */}
      <AppBar position="fixed" sx={{ display: { md: 'none' }, bgcolor: '#1a237e', zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton color="inherit" onClick={() => setOpen(true)}><MenuIcon/></IconButton>
          <Typography variant="h6" sx={{ ml: 1, fontWeight: 700 }}>Almacén</Typography>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      {isMobile ? (
        <Drawer variant="temporary" open={open} onClose={() => setOpen(false)}
          sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}>{drawer}</Drawer>
      ) : (
        <Drawer variant={open ? 'permanent' : 'temporary'} open={open}
          sx={{ width: open ? DRAWER_WIDTH : 0, flexShrink: 0,
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box', border: 'none' } }}>
          {drawer}
        </Drawer>
      )}

      {/* Main */}
      <Box component="main"
        sx={{ flex: 1, bgcolor: 'background.default', minHeight: '100vh',
          mt: { xs: 7, md: 0 }, overflow: 'auto' }}>
        {!isMobile && !open && (
          <IconButton onClick={() => setOpen(true)}
            sx={{ position: 'fixed', left: 8, top: 8, zIndex: 1300, bgcolor: '#1a237e', color: 'white',
              '&:hover': { bgcolor: '#283593' }, boxShadow: 2 }}>
            <MenuIcon/>
          </IconButton>
        )}
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          <Outlet/>
        </Box>
      </Box>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        <MenuItem onClick={() => { logout(); setAnchorEl(null) }}>
          <Logout fontSize="small" sx={{ mr: 1 }}/> Cerrar sesión
        </MenuItem>
      </Menu>
    </Box>
  )
}
'@

# ─── components/PageHeader.tsx ────────────────────────────────────────────────
W 'components\PageHeader.tsx' @'
import { Box, Typography, Button, Breadcrumbs, Link } from '@mui/material'
import { Add } from '@mui/icons-material'

interface Props {
  title: string
  subtitle?: string
  breadcrumbs?: { label: string; href?: string }[]
  action?: { label: string; onClick: () => void; icon?: React.ReactNode }
}

export default function PageHeader({ title, subtitle, breadcrumbs, action }: Props) {
  return (
    <Box sx={{ mb: 3 }}>
      {breadcrumbs && (
        <Breadcrumbs sx={{ mb: 1 }}>
          {breadcrumbs.map((b, i) =>
            b.href
              ? <Link key={i} underline="hover" color="inherit" href={b.href} sx={{ fontSize: 13 }}>{b.label}</Link>
              : <Typography key={i} color="text.primary" sx={{ fontSize: 13 }}>{b.label}</Typography>
          )}
        </Breadcrumbs>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>{title}</Typography>
          {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
        </Box>
        {action && (
          <Button variant="contained" startIcon={action.icon ?? <Add/>} onClick={action.onClick}>
            {action.label}
          </Button>
        )}
      </Box>
    </Box>
  )
}
'@

# ─── components/KpiCard.tsx ───────────────────────────────────────────────────
W 'components\KpiCard.tsx' @'
import { Card, CardContent, Typography, Box, Skeleton } from '@mui/material'

interface Props {
  title: string; value: string | number; subtitle?: string
  icon: React.ReactNode; color?: string; loading?: boolean
}

export default function KpiCard({ title, value, subtitle, icon, color = '#1976d2', loading }: Props) {
  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="body2" color="text.secondary" fontWeight={500}>{title}</Typography>
            {loading
              ? <Skeleton width={80} height={40}/>
              : <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>{value}</Typography>}
            {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
          </Box>
          <Box sx={{ bgcolor: `${color}18`, p: 1.5, borderRadius: 2, color }}>
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  )
}
'@

# ─── components/StatusChip.tsx ────────────────────────────────────────────────
W 'components\StatusChip.tsx' @'
import { Chip } from '@mui/material'
import type { EstadoSolicitud } from '../types'

const COLOR_MAP: Record<string, 'default'|'warning'|'info'|'success'|'error'|'primary'> = {
  PENDIENTE: 'warning', ACEPTADO: 'info', APROBADO: 'primary',
  ENTREGADO: 'success', DEVUELTO: 'default', RECHAZADO: 'error', ANULADO: 'error',
  ACTIVA: 'success', ANULADA: 'error',
}

export default function StatusChip({ estado }: { estado: string }) {
  return <Chip label={estado} color={COLOR_MAP[estado] ?? 'default'} size="small" variant="outlined"/>
}
'@

# ─── components/ConfirmDialog.tsx ─────────────────────────────────────────────
W 'components\ConfirmDialog.tsx' @'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material'

interface Props {
  open: boolean; title: string; message: string
  onConfirm: () => void; onCancel: () => void
  confirmLabel?: string; loading?: boolean
}

export default function ConfirmDialog({ open, title, message, onConfirm, onCancel, confirmLabel = 'Confirmar', loading }: Props) {
  return (
    <Dialog open={open} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><Typography>{message}</Typography></DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={loading}>Cancelar</Button>
        <Button variant="contained" onClick={onConfirm} disabled={loading}>{confirmLabel}</Button>
      </DialogActions>
    </Dialog>
  )
}
'@

# ─── main.tsx ────────────────────────────────────────────────────────────────
W 'main.tsx' @'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider, CssBaseline } from '@mui/material'
import { LocalizationProvider } from '@mui/x-date-pickers'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import 'dayjs/locale/es'
import App from './App'
import theme from './theme'
import { AuthProvider } from './context/AuthContext'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline/>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
        <BrowserRouter>
          <AuthProvider>
            <App/>
          </AuthProvider>
        </BrowserRouter>
      </LocalizationProvider>
    </ThemeProvider>
  </React.StrictMode>
)
'@

Write-Host "Base structure done"
