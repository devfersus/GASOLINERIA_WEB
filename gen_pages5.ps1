$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── RequerimientosPage ────────────────────────────────────────────────────────
W 'pages\Compras\RequerimientosPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Tabs, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Autocomplete, Divider
} from '@mui/material'
import { Add, CheckCircle, Block } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import ConfirmDialog from '../../components/ConfirmDialog'
import { comprasApi } from '../../api/compras'
import { catalogoApi } from '../../api/catalogo'
import type { RequerimientoResumen, Producto } from '../../types'
import { useAuth } from '../../context/AuthContext'

const ESTADOS = ['PENDIENTE', 'APROBADO', 'ANULADO']

export default function RequerimientosPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState(0)
  const [rows, setRows] = useState<RequerimientoResumen[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [productos, setProductos] = useState<Producto[]>([])
  const [saving, setSaving] = useState(false)
  const [anularId, setAnularId] = useState<number | null>(null)
  const [form, setForm] = useState({
    observacion: '',
    detalles: [{ productoId: 0, cantidadRequerida: '', observacion: '' }]
  })
  const PAGE_SIZE = 20
  const estado = ESTADOS[tab]

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await comprasApi.listarRequerimientos(page, PAGE_SIZE, estado)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar requerimientos') }
    finally { setLoading(false) }
  }, [page, estado])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    catalogoApi.listarProductos(1, 200).then(r => setProductos(r.data.items))
  }, [])

  const addDetalle = () => setForm(f => ({
    ...f, detalles: [...f.detalles, { productoId: 0, cantidadRequerida: '', observacion: '' }]
  }))
  const updDetalle = (i: number, k: string, v: unknown) => setForm(f => ({
    ...f, detalles: f.detalles.map((d, j) => j === i ? { ...d, [k]: v } : d)
  }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await comprasApi.crearRequerimiento({
        observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0,
        detalles: form.detalles.filter(d => d.productoId && d.cantidadRequerida).map(d => ({
          productoId: d.productoId, cantidadRequerida: +d.cantidadRequerida,
          observacion: d.observacion || undefined
        }))
      })
      setOpen(false)
      setForm({ observacion: '', detalles: [{ productoId: 0, cantidadRequerida: '', observacion: '' }] })
      load()
    } catch { setError('Error al crear requerimiento') }
    finally { setSaving(false) }
  }

  const aprobar = async (id: number) => {
    try {
      await comprasApi.aprobarRequerimiento(id, { usuarioId: user?.id ?? 0 })
      load()
    } catch { setError('Error al aprobar') }
  }

  const anular = async () => {
    if (!anularId) return
    try {
      await comprasApi.anularRequerimiento(anularId)
      setAnularId(null); load()
    } catch { setError('Error al anular') }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Requerimientos de compra" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => setOpen(true)}>Nuevo</Button>}/>

      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(1) }}>
          {ESTADOS.map(e => <Tab key={e} label={e}/>)}
        </Tabs>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>ID</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Solicitante</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Observación</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" fontFamily="monospace">#{r.id}</Typography></TableCell>
                <TableCell>{new Date(r.fechaCreacion).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.usuarioNombre}</TableCell>
                <TableCell><StatusChip status={r.estado}/></TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{r.observacion ?? '—'}</TableCell>
                <TableCell align="center">
                  {r.estado === 'PENDIENTE' && (
                    <>
                      <Tooltip title="Aprobar">
                        <IconButton size="small" color="success" onClick={() => aprobar(r.id)}>
                          <CheckCircle fontSize="small"/>
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Anular">
                        <IconButton size="small" color="error" onClick={() => setAnularId(r.id)}>
                          <Block fontSize="small"/>
                        </IconButton>
                      </Tooltip>
                    </>
                  )}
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

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Nuevo requerimiento</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField label="Observación" value={form.observacion}
            onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
          <Divider/>
          <Typography variant="subtitle2">Productos requeridos</Typography>
          {form.detalles.map((d, i) => (
            <Grid container spacing={1} key={i}>
              <Grid item xs={6}>
                <Autocomplete options={productos} getOptionLabel={o => `${o.codigo} - ${o.nombre}`}
                  onChange={(_, v) => updDetalle(i, 'productoId', v?.id ?? 0)}
                  renderInput={p => <TextField {...p} label="Producto" size="small" fullWidth/>}/>
              </Grid>
              <Grid item xs={3}>
                <TextField label="Cantidad" type="number" size="small" value={d.cantidadRequerida}
                  onChange={e => updDetalle(i, 'cantidadRequerida', e.target.value)} fullWidth/>
              </Grid>
              <Grid item xs={3}>
                <TextField label="Obs." size="small" value={d.observacion}
                  onChange={e => updDetalle(i, 'observacion', e.target.value)} fullWidth/>
              </Grid>
            </Grid>
          ))}
          <Button size="small" onClick={addDetalle} sx={{ alignSelf: 'flex-start' }}>+ Agregar</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? <CircularProgress size={18}/> : 'Crear'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={!!anularId} title="Anular requerimiento"
        message={`¿Anular el requerimiento #${anularId}?`}
        onConfirm={anular} onCancel={() => setAnularId(null)}/>
    </>
  )
}
'@

# ─── OrdenesCompraPage ─────────────────────────────────────────────────────────
W 'pages\Compras\OrdenesCompraPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, Pagination, CircularProgress, Alert, Typography,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Grid, Autocomplete, Divider, Chip, IconButton, Tooltip
} from '@mui/material'
import { Add, Block } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import ConfirmDialog from '../../components/ConfirmDialog'
import { comprasApi } from '../../api/compras'
import { catalogoApi } from '../../api/catalogo'
import { personasApi } from '../../api/personas'
import type { CompraResumen, Producto, Proveedor } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function OrdenesCompraPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<CompraResumen[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [productos, setProductos] = useState<Producto[]>([])
  const [proveedores, setProveedores] = useState<Proveedor[]>([])
  const [saving, setSaving] = useState(false)
  const [anularId, setAnularId] = useState<number | null>(null)
  const [form, setForm] = useState({
    proveedorId: 0, requerimientoId: '', observacion: '',
    detalles: [{ productoId: 0, cantidad: '', costoUnitario: '' }]
  })
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await comprasApi.listarCompras(page, PAGE_SIZE)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar compras') }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    catalogoApi.listarProductos(1, 200).then(r => setProductos(r.data.items))
    personasApi.listarProveedores(1, 200).then(r => setProveedores(r.data.items))
  }, [])

  const addDetalle = () => setForm(f => ({
    ...f, detalles: [...f.detalles, { productoId: 0, cantidad: '', costoUnitario: '' }]
  }))
  const updDet = (i: number, k: string, v: unknown) => setForm(f => ({
    ...f, detalles: f.detalles.map((d, j) => j === i ? { ...d, [k]: v } : d)
  }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await comprasApi.registrarCompra({
        proveedorId: form.proveedorId || undefined,
        requerimientoId: form.requerimientoId ? +form.requerimientoId : undefined,
        observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0,
        detalles: form.detalles.filter(d => d.productoId && d.cantidad).map(d => ({
          productoId: d.productoId, cantidad: +d.cantidad,
          costoUnitario: d.costoUnitario ? +d.costoUnitario : undefined
        }))
      })
      setOpen(false)
      setForm({ proveedorId: 0, requerimientoId: '', observacion: '', detalles: [{ productoId: 0, cantidad: '', costoUnitario: '' }] })
      load()
    } catch { setError('Error al registrar compra') }
    finally { setSaving(false) }
  }

  const anular = async () => {
    if (!anularId) return
    try { await comprasApi.anularCompra(anularId); setAnularId(null); load() }
    catch { setError('Error al anular') }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Órdenes de compra" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => setOpen(true)}>Registrar compra</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>ID</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Proveedor</TableCell>
              <TableCell align="right">Total ítems</TableCell>
              <TableCell align="right">Costo total</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" fontFamily="monospace">#{r.id}</Typography></TableCell>
                <TableCell>{new Date(r.fecha).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.proveedorNombre ?? '—'}</TableCell>
                <TableCell align="right">{r.totalItems}</TableCell>
                <TableCell align="right">{r.costoTotal ? `S/ ${r.costoTotal.toFixed(2)}` : '—'}</TableCell>
                <TableCell>
                  <Chip label={r.estado} size="small"
                    color={r.estado === 'ACTIVA' ? 'success' : 'default'}/>
                </TableCell>
                <TableCell align="center">
                  {r.estado === 'ACTIVA' && (
                    <Tooltip title="Anular">
                      <IconButton size="small" color="error" onClick={() => setAnularId(r.id)}>
                        <Block fontSize="small"/>
                      </IconButton>
                    </Tooltip>
                  )}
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

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Registrar compra</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <Autocomplete options={proveedores} getOptionLabel={o => o.nombre}
                onChange={(_, v) => setForm(f => ({ ...f, proveedorId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Proveedor (opcional)" fullWidth/>}/>
            </Grid>
            <Grid item xs={6}>
              <TextField label="N° Requerimiento (opcional)" type="number"
                value={form.requerimientoId}
                onChange={e => setForm(f => ({ ...f, requerimientoId: e.target.value }))} fullWidth/>
            </Grid>
            <Grid item xs={12}>
              <TextField label="Observación" value={form.observacion}
                onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
            </Grid>
          </Grid>
          <Divider/>
          <Typography variant="subtitle2">Productos</Typography>
          {form.detalles.map((d, i) => (
            <Grid container spacing={1} key={i}>
              <Grid item xs={6}>
                <Autocomplete options={productos} getOptionLabel={o => `${o.codigo} - ${o.nombre}`}
                  onChange={(_, v) => updDet(i, 'productoId', v?.id ?? 0)}
                  renderInput={p => <TextField {...p} label="Producto" size="small" fullWidth/>}/>
              </Grid>
              <Grid item xs={3}>
                <TextField label="Cantidad" type="number" size="small" value={d.cantidad}
                  onChange={e => updDet(i, 'cantidad', e.target.value)} fullWidth/>
              </Grid>
              <Grid item xs={3}>
                <TextField label="Costo unit." type="number" size="small" value={d.costoUnitario}
                  onChange={e => updDet(i, 'costoUnitario', e.target.value)} fullWidth/>
              </Grid>
            </Grid>
          ))}
          <Button size="small" onClick={addDetalle} sx={{ alignSelf: 'flex-start' }}>+ Agregar</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? <CircularProgress size={18}/> : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={!!anularId} title="Anular compra"
        message={`¿Anular la compra #${anularId}?`}
        onConfirm={anular} onCancel={() => setAnularId(null)}/>
    </>
  )
}
'@

Write-Host "Compras pages done"
