import { useState, useEffect, useCallback } from 'react'
import {
  Box, Button, TextField, InputAdornment, Chip, IconButton, Tooltip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Pagination, Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, Switch, FormControlLabel,
  CircularProgress, Alert, Typography, Grid
} from '@mui/material'
import { Search, Add, Edit } from '@mui/icons-material'
import { mensajeError } from '../../utils/textos'
import PageHeader from '../../components/PageHeader'
import { catalogoApi } from '../../api/catalogo'
import type { Producto, Categoria, UnidadMedida } from '../../types'

interface FormData {
  codigo: string; nombre: string; descripcion: string
  costo: number; precio: number; precioMinimo: number
  unidadMedidaId: number | ''; categoriaId: number | ''
  subcategoriaId?: number; marcaId?: number
  stockMinimo: number
  afectacionIgv: string; controlStock: boolean; activo: boolean
}

const EMPTY: FormData = {
  codigo: '', nombre: '', descripcion: '',
  costo: 0, precio: 0, precioMinimo: 0,
  unidadMedidaId: '', categoriaId: '',
  stockMinimo: 0,
  afectacionIgv: 'G', controlStock: true, activo: true
}

export default function ProductosPage() {
  const [rows, setRows] = useState<Producto[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [unidades, setUnidades] = useState<UnidadMedida[]>([])
  const [catFilter, setCatFilter] = useState<number | ''>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<FormData>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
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
    catalogoApi.listarCategorias(1, 500).then(r => setCategorias(r.data.items ?? [])).catch(() => {})
    catalogoApi.listarUnidades().then(r => setUnidades(r.data ?? [])).catch(() => {})
  }, [])

  const handleOpen = async (row?: Producto) => {
    if (row) {
      // La lista no trae todos los campos: se pide la ficha completa para no perder datos al guardar
      let p: Producto
      try { p = (await catalogoApi.obtenerProducto(row.id)).data }
      catch { setError('Error al cargar el producto'); return }
      setError('')
      setForm({
        codigo: p.codigo ?? '', nombre: p.nombre, descripcion: p.descripcion ?? '',
        costo: p.costo ?? 0, precio: p.precio ?? 0, precioMinimo: p.precioMinimo ?? 0,
        unidadMedidaId: p.unidadMedidaId ?? '', categoriaId: p.categoriaId ?? '',
        subcategoriaId: p.subcategoriaId ?? undefined, marcaId: p.marcaId ?? undefined,
        stockMinimo: p.stockMinimo ?? 0,
        afectacionIgv: p.afectacionIgv ?? 'G', controlStock: p.controlStock, activo: p.activo
      })
      setEditId(p.id)
    } else {
      setForm(EMPTY); setEditId(null)
    }
    setFormError('')
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      const payload = {
        codigo: form.codigo || null,
        nombre: form.nombre,
        descripcion: form.descripcion || null,
        costo: form.costo,
        precio: form.precio,
        precioMinimo: form.precioMinimo,
        unidadMedidaId: form.unidadMedidaId || undefined,
        categoriaId: form.categoriaId || undefined,
        subcategoriaId: form.subcategoriaId,
        marcaId: form.marcaId,
        stockMinimo: form.stockMinimo,
        afectacionIgv: form.afectacionIgv || 'G',
        controlStock: form.controlStock,
        activo: form.activo,
      }
      if (editId) await catalogoApi.actualizarProducto(editId, payload as unknown as Producto)
      else await catalogoApi.crearProducto(payload as unknown as Producto)
      setOpen(false); load()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'Error al guardar'))
    } finally { setSaving(false) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Productos" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo producto</Button>}/>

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
              <TableCell>Unidad</TableCell>
              <TableCell align="right">Stock mínimo</TableCell>
              <TableCell>¿Se controla el stock?</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>No se encontraron productos</TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" fontFamily="monospace">{r.codigo}</Typography></TableCell>
                <TableCell>{r.nombre}</TableCell>
                <TableCell>{r.categoriaNombre ?? '—'}</TableCell>
                <TableCell>{r.unidadMedida ?? '—'}</TableCell>
                <TableCell align="right">{r.stockMinimo ?? '—'}</TableCell>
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
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <TextField label="Código" value={form.codigo} onChange={e => setForm(f => ({ ...f, codigo: e.target.value }))} fullWidth size="small"/>
          <TextField label="Nombre" value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth size="small" required/>
          <TextField label="Descripción" value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} fullWidth multiline rows={2} size="small"/>
          <Grid container spacing={2}>
            <Grid size={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Unidad de medida</InputLabel>
                <Select value={form.unidadMedidaId} label="Unidad de medida"
                  onChange={e => setForm(f => ({ ...f, unidadMedidaId: e.target.value as number }))}>
                  {unidades.map(u => <MenuItem key={u.id} value={u.id}>{u.nombre}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Categoría</InputLabel>
                <Select value={form.categoriaId} label="Categoría"
                  onChange={e => setForm(f => ({ ...f, categoriaId: e.target.value as number }))}>
                  {categorias.map(c => <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          <Grid container spacing={2}>
            <Grid size={4}>
              <TextField label="Costo" type="number" value={form.costo}
                onChange={e => setForm(f => ({ ...f, costo: +e.target.value }))} fullWidth size="small"/>
            </Grid>
            <Grid size={4}>
              <TextField label="Precio" type="number" value={form.precio}
                onChange={e => setForm(f => ({ ...f, precio: +e.target.value }))} fullWidth size="small"/>
            </Grid>
            <Grid size={4}>
              <TextField label="Precio mínimo" type="number" value={form.precioMinimo}
                onChange={e => setForm(f => ({ ...f, precioMinimo: +e.target.value }))} fullWidth size="small"/>
            </Grid>
          </Grid>
          <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
            <FormControlLabel control={<Switch checked={form.controlStock}
              onChange={e => setForm(f => ({ ...f, controlStock: e.target.checked }))}/>}
              label="Controlar stock"/>
            {form.controlStock && (
              <TextField label="Stock mínimo" type="number" value={form.stockMinimo}
                onChange={e => setForm(f => ({ ...f, stockMinimo: +e.target.value }))} size="small" sx={{ width: 140 }}/>
            )}
            {editId && (
              <FormControlLabel control={<Switch checked={form.activo}
                onChange={e => setForm(f => ({ ...f, activo: e.target.checked }))}/>}
                label="Activo"/>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !form.nombre || !form.unidadMedidaId || !form.categoriaId}>
            {saving ? <CircularProgress size={18}/> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
