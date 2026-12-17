$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── UsuariosPage ──────────────────────────────────────────────────────────────
W 'pages\Seguridad\UsuariosPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, TextField, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, FormControl, InputLabel, Select, MenuItem
} from '@mui/material'
import { Search, Add, Edit, Key } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { seguridadApi } from '../../api/seguridad'
import type { Usuario, Perfil } from '../../types'

const EMPTY = { alias: '', perfilId: 0, rolFuncional: 'ALMACENERO', activo: true, password: '' }

export default function UsuariosPage() {
  const [rows, setRows] = useState<Usuario[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [perfiles, setPerfiles] = useState<Perfil[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<typeof EMPTY>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await seguridadApi.listarUsuarios(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar usuarios') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    seguridadApi.listarPerfiles(1, 100).then(r => setPerfiles(r.data.items))
  }, [])

  const handleOpen = (u?: Usuario) => {
    if (u) { setForm({ alias: u.alias, perfilId: u.perfilId, rolFuncional: u.rolFuncional, activo: u.activo, password: '' }); setEditId(u.id) }
    else { setForm(EMPTY); setEditId(null) }
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editId) await seguridadApi.actualizarUsuario(editId, form)
      else await seguridadApi.crearUsuario(form)
      setOpen(false); load()
    } catch { setError('Error al guardar usuario') }
    finally { setSaving(false) }
  }

  return (
    <>
      <PageHeader title="Usuarios del sistema" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo usuario</Button>}/>

      <Paper sx={{ mb: 2, p: 2 }}>
        <TextField size="small" placeholder="Buscar…" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small"/></InputAdornment> }}
          sx={{ minWidth: 280 }}/>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Alias</TableCell>
              <TableCell>Perfil</TableCell>
              <TableCell>Rol funcional</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography fontFamily="monospace" fontWeight={600}>{r.alias}</Typography></TableCell>
                <TableCell>{r.perfilNombre ?? '—'}</TableCell>
                <TableCell>
                  <Chip label={r.rolFuncional} size="small"
                    color={r.rolFuncional === 'APROBADOR' ? 'primary' : r.rolFuncional === 'ALMACENERO' ? 'info' : 'default'}
                    variant="outlined"/>
                </TableCell>
                <TableCell>
                  <Chip label={r.activo ? 'Activo' : 'Inactivo'} size="small"
                    color={r.activo ? 'success' : 'default'}/>
                </TableCell>
                <TableCell align="center">
                  <Tooltip title="Editar">
                    <IconButton size="small" onClick={() => handleOpen(r)}><Edit fontSize="small"/></IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {Math.ceil(total / PAGE_SIZE) > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination count={Math.ceil(total / PAGE_SIZE)} page={page} onChange={(_, v) => setPage(v)} color="primary"/>
        </Box>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editId ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField label="Alias (nombre de usuario)" value={form.alias}
            onChange={e => setForm(f => ({ ...f, alias: e.target.value }))} fullWidth autoFocus
            disabled={!!editId}/>
          {!editId && (
            <TextField label="Contraseña inicial" type="password" value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))} fullWidth/>
          )}
          <FormControl fullWidth>
            <InputLabel>Perfil</InputLabel>
            <Select value={form.perfilId} label="Perfil"
              onChange={e => setForm(f => ({ ...f, perfilId: e.target.value as number }))}>
              {perfiles.map(p => <MenuItem key={p.id} value={p.id}>{p.nombre}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel>Rol funcional</InputLabel>
            <Select value={form.rolFuncional} label="Rol funcional"
              onChange={e => setForm(f => ({ ...f, rolFuncional: e.target.value }))}>
              <MenuItem value="APROBADOR">Aprobador</MenuItem>
              <MenuItem value="ALMACENERO">Almacenero</MenuItem>
              <MenuItem value="TRABAJADOR">Trabajador</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.alias || (!editId && !form.password)}>
            {saving ? <CircularProgress size={18}/> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
'@

# ─── PerfilesPage ──────────────────────────────────────────────────────────────
W 'pages\Seguridad\PerfilesPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, TextField, Dialog, DialogTitle, DialogContent,
  DialogActions, Chip
} from '@mui/material'
import { Add, Edit } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { seguridadApi } from '../../api/seguridad'
import type { Perfil } from '../../types'

const EMPTY: Partial<Perfil> = { nombre: '', descripcion: '' }

export default function PerfilesPage() {
  const [rows, setRows] = useState<Perfil[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<typeof EMPTY>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await seguridadApi.listarPerfiles(page, PAGE_SIZE)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar perfiles') }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { load() }, [load])

  const handleOpen = (p?: Perfil) => {
    if (p) { setForm({ ...p }); setEditId(p.id) }
    else { setForm(EMPTY); setEditId(null) }
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editId) await seguridadApi.actualizarPerfil(editId, form as Perfil)
      else await seguridadApi.crearPerfil(form as Perfil)
      setOpen(false); load()
    } catch { setError('Error al guardar') }
    finally { setSaving(false) }
  }

  return (
    <>
      <PageHeader title="Perfiles de acceso" subtitle={`${total} perfiles`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo perfil</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Nombre</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell align="right">Usuarios</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell fontWeight={600}>{r.nombre}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.descripcion ?? '—'}</TableCell>
                <TableCell align="right">
                  <Chip label={r.totalUsuarios ?? 0} size="small" color="primary" variant="outlined"/>
                </TableCell>
                <TableCell align="center">
                  <Tooltip title="Editar">
                    <IconButton size="small" onClick={() => handleOpen(r)}><Edit fontSize="small"/></IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {Math.ceil(total / PAGE_SIZE) > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination count={Math.ceil(total / PAGE_SIZE)} page={page} onChange={(_, v) => setPage(v)} color="primary"/>
        </Box>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editId ? 'Editar perfil' : 'Nuevo perfil'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField label="Nombre" value={form.nombre ?? ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth autoFocus/>
          <TextField label="Descripción" value={form.descripcion ?? ''} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} fullWidth multiline rows={2}/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !form.nombre}>
            {saving ? <CircularProgress size={18}/> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
'@

Write-Host "Seguridad pages done"
