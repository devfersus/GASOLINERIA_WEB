import React, { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  Box, Drawer, AppBar, Toolbar, Typography, IconButton, List, ListItemButton,
  ListItemIcon, ListItemText, Divider, Avatar, Menu, MenuItem, Tooltip,
  Collapse, useTheme, useMediaQuery, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, Button, TextField, Alert, CircularProgress
} from '@mui/material'
import {
  Menu as MenuIcon, Inventory2, Category, People, Warehouse, ShoppingCart,
  Build, LocalGasStation, Security, Dashboard, ExpandLess, ExpandMore,
  AccountCircle, Logout, ChevronLeft, Lock
} from '@mui/icons-material'
import { useAuth } from '../context/AuthContext'
import { authApi } from '../api/auth'

const DRAWER_WIDTH = 240

const NAV_ITEMS = [
  { label: 'Inicio',   icon: <Dashboard/>,        path: '/' },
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
    { label: 'Compras',        path: '/compras/ordenes' },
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
  { label: 'Combustible', icon: <LocalGasStation/>,   path: '/combustible', children: [
    { label: 'Entregas', path: '/combustible' },
    { label: 'Tanques',  path: '/combustible/tanques' },
  ]},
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
  // Cambiar contraseña
  const [pwdOpen, setPwdOpen] = useState(false)
  const [pwdSaving, setPwdSaving] = useState(false)
  const [pwdError, setPwdError] = useState('')
  const [pwdSuccess, setPwdSuccess] = useState('')
  const [pwdForm, setPwdForm] = useState({ passwordActual: '', passwordNuevo: '', confirmacion: '' })

  const openPwdDialog = () => {
    setPwdForm({ passwordActual: '', passwordNuevo: '', confirmacion: '' })
    setPwdError(''); setPwdSuccess('')
    setPwdOpen(true)
  }

  const handlePwdSave = async () => {
    setPwdError(''); setPwdSuccess('')
    if (pwdForm.passwordNuevo !== pwdForm.confirmacion) {
      setPwdError('Las contraseñas no coinciden')
      return
    }
    if (pwdForm.passwordNuevo.length < 4) {
      setPwdError('La contraseña nueva debe tener al menos 4 caracteres')
      return
    }
    setPwdSaving(true)
    try {
      await authApi.cambiarPassword({
        usuarioId: user?.id ?? 0,
        passwordActual: pwdForm.passwordActual,
        passwordNuevo: pwdForm.passwordNuevo
      })
      setPwdSuccess('Contraseña actualizada correctamente')
      setPwdForm({ passwordActual: '', passwordNuevo: '', confirmacion: '' })
    } catch (e: unknown) {
      setPwdError((e as any)?.response?.data?.detail || 'Error al cambiar contraseña')
    } finally { setPwdSaving(false) }
  }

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
              onClick={() => { if (item.children) { toggleExpand(item.label) } else { navigate(item.path); if (isMobile) setOpen(false) } }}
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
                    <ListItemButton key={child.path} onClick={() => { navigate(child.path); if (isMobile) setOpen(false) }}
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
          <Typography variant="body2" noWrap sx={{ color: "white", fontWeight: 600, fontSize: 12 }}>{user?.alias}</Typography>
          <Chip label={user?.rolFuncional ?? 'Usuario'} size="small"
            sx={{ height: 16, fontSize: 10, bgcolor: 'rgba(255,255,255,.2)', color: 'white', mt: 0.25 }}/>
        </Box>
        <Tooltip title="Cambiar contraseña">
          <IconButton size="small" onClick={openPwdDialog} sx={{ color: 'rgba(255,255,255,.7)' }}><Lock fontSize="small"/></IconButton>
        </Tooltip>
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

      {/* Cambiar contraseña dialog */}
      <Dialog open={pwdOpen} onClose={() => setPwdOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Cambiar contraseña</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          {pwdError && <Alert severity="error" onClose={() => setPwdError('')}>{pwdError}</Alert>}
          {pwdSuccess && <Alert severity="success">{pwdSuccess}</Alert>}
          <TextField label="Contraseña actual" type="password" value={pwdForm.passwordActual}
            onChange={e => setPwdForm(f => ({ ...f, passwordActual: e.target.value }))} fullWidth autoFocus/>
          <TextField label="Nueva contraseña" type="password" value={pwdForm.passwordNuevo}
            onChange={e => setPwdForm(f => ({ ...f, passwordNuevo: e.target.value }))} fullWidth/>
          <TextField label="Confirmar nueva contraseña" type="password" value={pwdForm.confirmacion}
            onChange={e => setPwdForm(f => ({ ...f, confirmacion: e.target.value }))} fullWidth/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPwdOpen(false)}>Cerrar</Button>
          <Button variant="contained" onClick={handlePwdSave}
            disabled={pwdSaving || !pwdForm.passwordActual || !pwdForm.passwordNuevo || !pwdForm.confirmacion}>
            {pwdSaving ? <CircularProgress size={18}/> : 'Cambiar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

