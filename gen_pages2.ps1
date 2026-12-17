$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── ProductosPage ─────────────────────────────────────────────────────────────
W 'pages\Catalogo\ProductosPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Button, TextField, InputAdornment, Chip, IconButton, Tooltip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Pagination, Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, Switch, FormControlLabel,
  CircularProgress, Alert, Typography, Avatar
} from '@mui/material'
import { Search, Add, Edit, Visibility, FilterList } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { catalogoApi } from '../../api/catalogo'
import type { Producto, Categoria } from '../../types'

const EMPTY: Partial<Producto> & { password?: string } = {
  codigo: '', nombre: '', descripcion: '', unidadMedida: '', categoriaId: undefined,
  stockMinimo: 0, controlStock: true, activo: true
}

export default function ProductosPage() {
  const [rows, setRows] = useState<Producto[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [catFilter, setCatFilter] = useState<number | ''>('')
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
      const { data } = await catalogoApi.listarProductos(
        page, PAGE_SIZE, search || undefined, catFilter || undefined
      )
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar productos') }
    finally { setLoading(false) }
  }, [page, search, catFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    catalogoApi.listarCategorias(1, 100).then(r => setCategorias(r.data.items))
  }, [])

  const handleOpen = (p?: Producto) => {
    if (p) { setForm({ ...p }); setEditId(p.id) }
    else { setForm(EMPTY); setEditId(null) }
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editId) await catalogoApi.actualizarProducto(editId, form as Producto)
      else await catalogoApi.crearProducto(form as Producto)
      setOpen(false); load()
    } catch { setError('Error al guardar') }
    finally { setSaving(false) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Productos" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo</Button>}/>

      <Paper sx={{ mb: 2, p: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField size="small" placeholder="Buscar…" value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small"/></InputAdornment> }}
            sx={{ minWidth: 240 }}/>
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Categoría</InputLabel>
            <Select value={catFilter} label="Categoría" onChange={e => { setCatFilter(e.target.value as number | ''); setPage(1) }}>
              <MenuItem value="">Todas</MenuItem>
              {categorias.map(c => <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>)}
            </Select>
          </FormControl>
        </Box>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Código</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Categoría</TableCell>
              <TableCell>U/M</TableCell>
              <TableCell align="right">Stock mín.</TableCell>
              <TableCell>Control</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>Sin resultados</TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" fontFamily="monospace">{r.codigo}</Typography></TableCell>
                <TableCell>{r.nombre}</TableCell>
                <TableCell>{r.categoriaNombre ?? '—'}</TableCell>
                <TableCell>{r.unidadMedida}</TableCell>
                <TableCell align="right">{r.stockMinimo}</TableCell>
                <TableCell>
                  <Chip label={r.controlStock ? 'Sí' : 'No'} size="small"
                    color={r.controlStock ? 'primary' : 'default'} variant="outlined"/>
                </TableCell>
                <TableCell>
                  <Chip label={r.activo ? 'Activo' : 'Inactivo'} size="small"
                    color={r.activo ? 'success' : 'default'} variant="filled"/>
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

      {pages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination count={pages} page={page} onChange={(_, v) => setPage(v)} color="primary"/>
        </Box>
      )}

      {/* Dialog crear/editar */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Editar producto' : 'Nuevo producto'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField label="Código" value={form.codigo ?? ''} onChange={e => setForm(f => ({ ...f, codigo: e.target.value }))} fullWidth/>
          <TextField label="Nombre" value={form.nombre ?? ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth/>
          <TextField label="Descripción" value={form.descripcion ?? ''} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} fullWidth multiline rows={2}/>
          <TextField label="Unidad de medida" value={form.unidadMedida ?? ''} onChange={e => setForm(f => ({ ...f, unidadMedida: e.target.value }))} fullWidth/>
          <FormControl fullWidth>
            <InputLabel>Categoría</InputLabel>
            <Select value={form.categoriaId ?? ''} label="Categoría" onChange={e => setForm(f => ({ ...f, categoriaId: e.target.value as number }))}>
              <MenuItem value="">Sin categoría</MenuItem>
              {categorias.map(c => <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField label="Stock mínimo" type="number" value={form.stockMinimo ?? 0}
            onChange={e => setForm(f => ({ ...f, stockMinimo: +e.target.value }))} fullWidth/>
          <FormControlLabel control={<Switch checked={form.controlStock ?? true}
            onChange={e => setForm(f => ({ ...f, controlStock: e.target.checked }))}/>}
            label="Control de stock"/>
          <FormControlLabel control={<Switch checked={form.activo ?? true}
            onChange={e => setForm(f => ({ ...f, activo: e.target.checked }))}/>}
            label="Activo"/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? <CircularProgress size={18}/> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
'@

# ─── CategoriasPage ────────────────────────────────────────────────────────────
W 'pages\Catalogo\CategoriasPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Button, TextField, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, IconButton, Tooltip, Pagination,
  Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress,
  Alert, Typography, Chip
} from '@mui/material'
import { Add, Edit } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { catalogoApi } from '../../api/catalogo'
import type { Categoria } from '../../types'

const EMPTY: Partial<Categoria> = { nombre: '', descripcion: '' }

export default function CategoriasPage() {
  const [rows, setRows] = useState<Categoria[]>([])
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
      const { data } = await catalogoApi.listarCategorias(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar categorías') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])

  const handleOpen = (c?: Categoria) => {
    if (c) { setForm({ ...c }); setEditId(c.id) }
    else { setForm(EMPTY); setEditId(null) }
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editId) await catalogoApi.actualizarCategoria(editId, form as Categoria)
      else await catalogoApi.crearCategoria(form as Categoria)
      setOpen(false); load()
    } catch { setError('Error al guardar') }
    finally { setSaving(false) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Categorías" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nueva</Button>}/>

      <Paper sx={{ mb: 2, p: 2 }}>
        <TextField size="small" placeholder="Buscar…" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }} sx={{ minWidth: 240 }}/>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>ID</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell align="right">Productos</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" color="text.secondary">{r.id}</Typography></TableCell>
                <TableCell fontWeight={600}>{r.nombre}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.descripcion ?? '—'}</TableCell>
                <TableCell align="right">
                  <Chip label={r.totalProductos ?? 0} size="small" color="primary" variant="outlined"/>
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

      {pages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination count={pages} page={page} onChange={(_, v) => setPage(v)} color="primary"/>
        </Box>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editId ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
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

Write-Host "Catalogo pages done"
