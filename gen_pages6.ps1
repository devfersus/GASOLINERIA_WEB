$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── TrabajadoresPage ──────────────────────────────────────────────────────────
W 'pages\Personas\TrabajadoresPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, TextField, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip
} from '@mui/material'
import { Search, Add, Edit } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { personasApi } from '../../api/personas'
import type { Trabajador } from '../../types'

const EMPTY: Partial<Trabajador> = { nombre: '', cargo: '', dni: '', activo: true }

export default function TrabajadoresPage() {
  const [rows, setRows] = useState<Trabajador[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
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
      const { data } = await personasApi.listarTrabajadores(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar trabajadores') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])

  const handleOpen = (t?: Trabajador) => {
    if (t) { setForm({ ...t }); setEditId(t.id) }
    else { setForm(EMPTY); setEditId(null) }
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editId) await personasApi.actualizarTrabajador(editId, form as Trabajador)
      else await personasApi.crearTrabajador(form as Trabajador)
      setOpen(false); load()
    } catch { setError('Error al guardar') }
    finally { setSaving(false) }
  }

  return (
    <>
      <PageHeader title="Trabajadores" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo</Button>}/>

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
              <TableCell>Nombre</TableCell>
              <TableCell>Cargo</TableCell>
              <TableCell>DNI</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{r.nombre}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.cargo ?? '—'}</TableCell>
                <TableCell><Typography variant="caption" fontFamily="monospace">{r.dni ?? '—'}</Typography></TableCell>
                <TableCell>
                  <Chip label={r.activo ? 'Activo' : 'Inactivo'} size="small"
                    color={r.activo ? 'success' : 'default'} variant="filled"/>
                </TableCell>
                <TableCell align="center">
                  <Tooltip title="Editar"><IconButton size="small" onClick={() => handleOpen(r)}><Edit fontSize="small"/></IconButton></Tooltip>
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
        <DialogTitle>{editId ? 'Editar trabajador' : 'Nuevo trabajador'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField label="Nombre completo" value={form.nombre ?? ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth autoFocus/>
          <TextField label="Cargo" value={form.cargo ?? ''} onChange={e => setForm(f => ({ ...f, cargo: e.target.value }))} fullWidth/>
          <TextField label="DNI" value={form.dni ?? ''} onChange={e => setForm(f => ({ ...f, dni: e.target.value }))} fullWidth/>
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

# ─── CarpetasPage ──────────────────────────────────────────────────────────────
W 'pages\Personas\CarpetasPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, TextField, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions
} from '@mui/material'
import { Search, Add, Edit } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { personasApi } from '../../api/personas'
import type { Carpeta } from '../../types'

const EMPTY: Partial<Carpeta> = { nombre: '', descripcion: '' }

export default function CarpetasPage() {
  const [rows, setRows] = useState<Carpeta[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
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
      const { data } = await personasApi.listarCarpetas(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar carpetas') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])

  const handleOpen = (c?: Carpeta) => {
    if (c) { setForm({ ...c }); setEditId(c.id) }
    else { setForm(EMPTY); setEditId(null) }
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editId) await personasApi.actualizarCarpeta(editId, form as Carpeta)
      else await personasApi.crearCarpeta(form as Carpeta)
      setOpen(false); load()
    } catch { setError('Error al guardar') }
    finally { setSaving(false) }
  }

  return (
    <>
      <PageHeader title="Carpetas / Áreas" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nueva</Button>}/>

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
              <TableCell>Nombre</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell align="right">Salidas hoy</TableCell>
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
                <TableCell align="right">{r.salidasHoy ?? 0}</TableCell>
                <TableCell align="center">
                  <Tooltip title="Editar"><IconButton size="small" onClick={() => handleOpen(r)}><Edit fontSize="small"/></IconButton></Tooltip>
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
        <DialogTitle>{editId ? 'Editar carpeta' : 'Nueva carpeta'}</DialogTitle>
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

# ─── ProveedoresPage ───────────────────────────────────────────────────────────
W 'pages\Personas\ProveedoresPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, TextField, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions
} from '@mui/material'
import { Search, Add, Edit } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { personasApi } from '../../api/personas'
import type { Proveedor } from '../../types'

const EMPTY: Partial<Proveedor> = { nombre: '', ruc: '', contacto: '', telefono: '', email: '' }

export default function ProveedoresPage() {
  const [rows, setRows] = useState<Proveedor[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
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
      const { data } = await personasApi.listarProveedores(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar proveedores') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])

  const handleOpen = (p?: Proveedor) => {
    if (p) { setForm({ ...p }); setEditId(p.id) }
    else { setForm(EMPTY); setEditId(null) }
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editId) await personasApi.actualizarProveedor(editId, form as Proveedor)
      else await personasApi.crearProveedor(form as Proveedor)
      setOpen(false); load()
    } catch { setError('Error al guardar') }
    finally { setSaving(false) }
  }

  return (
    <>
      <PageHeader title="Proveedores" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo</Button>}/>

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
              <TableCell>Nombre / Razón social</TableCell>
              <TableCell>RUC</TableCell>
              <TableCell>Contacto</TableCell>
              <TableCell>Teléfono</TableCell>
              <TableCell>Email</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell fontWeight={500}>{r.nombre}</TableCell>
                <TableCell><Typography variant="caption" fontFamily="monospace">{r.ruc ?? '—'}</Typography></TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.contacto ?? '—'}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.telefono ?? '—'}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.email ?? '—'}</TableCell>
                <TableCell align="center">
                  <Tooltip title="Editar"><IconButton size="small" onClick={() => handleOpen(r)}><Edit fontSize="small"/></IconButton></Tooltip>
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

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Editar proveedor' : 'Nuevo proveedor'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField label="Nombre / Razón social" value={form.nombre ?? ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth autoFocus/>
          <TextField label="RUC" value={form.ruc ?? ''} onChange={e => setForm(f => ({ ...f, ruc: e.target.value }))} fullWidth/>
          <TextField label="Persona de contacto" value={form.contacto ?? ''} onChange={e => setForm(f => ({ ...f, contacto: e.target.value }))} fullWidth/>
          <TextField label="Teléfono" value={form.telefono ?? ''} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} fullWidth/>
          <TextField label="Email" type="email" value={form.email ?? ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} fullWidth/>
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

Write-Host "Personas pages done"
