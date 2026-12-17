$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── StockPage ─────────────────────────────────────────────────────────────────
W 'pages\Inventario\StockPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, InputAdornment, Pagination, Chip, Alert,
  CircularProgress, Typography, LinearProgress, Tooltip
} from '@mui/material'
import { Search, Warning } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { inventarioApi } from '../../api/inventario'
import type { StockItem } from '../../types'

export default function StockPage() {
  const [rows, setRows] = useState<StockItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await inventarioApi.listarStock(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar stock') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])

  const pages = Math.ceil(total / PAGE_SIZE)

  const getStockColor = (item: StockItem) => {
    if (!item.controlStock) return 'text.secondary'
    if (item.stock <= 0) return '#d32f2f'
    if (item.stock <= item.stockMinimo) return '#ed6c02'
    return '#2e7d32'
  }

  const getChip = (item: StockItem) => {
    if (!item.controlStock) return <Chip label="Sin control" size="small" variant="outlined"/>
    if (item.stock <= 0) return <Chip label="Agotado" size="small" color="error"/>
    if (item.stock <= item.stockMinimo) return <Chip label="Bajo mínimo" size="small" color="warning"/>
    return <Chip label="Normal" size="small" color="success" variant="outlined"/>
  }

  return (
    <>
      <PageHeader title="Stock de productos" subtitle={`${total} productos`}/>

      <Paper sx={{ mb: 2, p: 2 }}>
        <TextField size="small" placeholder="Buscar producto…" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small"/></InputAdornment> }}
          sx={{ minWidth: 300 }}/>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <LinearProgress sx={{ mb: 1 }}/>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Código</TableCell>
              <TableCell>Producto</TableCell>
              <TableCell>Categoría</TableCell>
              <TableCell align="right">Stock actual</TableCell>
              <TableCell align="right">Stock mín.</TableCell>
              <TableCell>U/M</TableCell>
              <TableCell>Estado</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && !loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>Sin resultados</TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.productoId} hover>
                <TableCell><Typography variant="caption" fontFamily="monospace">{r.codigo}</Typography></TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {r.controlStock && r.stock <= r.stockMinimo && (
                      <Tooltip title="Stock bajo o agotado">
                        <Warning fontSize="small" sx={{ color: r.stock <= 0 ? '#d32f2f' : '#ed6c02' }}/>
                      </Tooltip>
                    )}
                    {r.nombre}
                  </Box>
                </TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.categoriaNombre ?? '—'}</TableCell>
                <TableCell align="right">
                  <Typography fontWeight={600} sx={{ color: getStockColor(r) }}>
                    {r.stock.toFixed(2)}
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>{r.stockMinimo.toFixed(2)}</TableCell>
                <TableCell>{r.unidadMedida}</TableCell>
                <TableCell>{getChip(r)}</TableCell>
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
    </>
  )
}
'@

# ─── EntradasPage ──────────────────────────────────────────────────────────────
W 'pages\Inventario\EntradasPage.tsx' @'
import { useState, useEffect } from 'react'
import {
  Box, Button, Paper, TextField, MenuItem, FormControl,
  InputLabel, Select, Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  CircularProgress, Alert, Typography, Chip, Pagination, Autocomplete
} from '@mui/material'
import { Add } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { inventarioApi } from '../../api/inventario'
import { catalogoApi } from '../../api/catalogo'
import type { MovimientoStock, Producto } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function EntradasPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<MovimientoStock[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [productos, setProductos] = useState<Producto[]>([])
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    productoId: 0, cantidad: '', costoUnitario: '', numeroGuia: '', observacion: ''
  })
  const PAGE_SIZE = 20

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await inventarioApi.listarMovimientos(page, PAGE_SIZE, undefined, 'ENTRADA')
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar entradas') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [page])
  useEffect(() => {
    catalogoApi.listarProductos(1, 200).then(r => setProductos(r.data.items))
  }, [])

  const handleSave = async () => {
    if (!form.productoId || !form.cantidad) return
    setSaving(true)
    try {
      await inventarioApi.registrarEntrada({
        productoId: form.productoId,
        cantidad: +form.cantidad,
        costoUnitario: form.costoUnitario ? +form.costoUnitario : undefined,
        numeroGuia: form.numeroGuia || undefined,
        observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0
      })
      setOpen(false)
      setForm({ productoId: 0, cantidad: '', costoUnitario: '', numeroGuia: '', observacion: '' })
      load()
    } catch { setError('Error al registrar entrada') }
    finally { setSaving(false) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Entradas de stock" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => setOpen(true)}>Registrar entrada</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Fecha</TableCell>
              <TableCell>Producto</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell align="right">Cantidad</TableCell>
              <TableCell align="right">Costo unit.</TableCell>
              <TableCell>N° Guía</TableCell>
              <TableCell>Observación</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{new Date(r.fecha).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.productoNombre}</TableCell>
                <TableCell><Chip label={r.tipo} size="small" color="success" variant="outlined"/></TableCell>
                <TableCell align="right" sx={{ color: '#2e7d32', fontWeight: 600 }}>+{r.cantidad}</TableCell>
                <TableCell align="right">{r.costoUnitario ? `S/ ${r.costoUnitario.toFixed(2)}` : '—'}</TableCell>
                <TableCell>{r.numeroGuia ?? '—'}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.observacion ?? '—'}</TableCell>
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

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar entrada</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <Autocomplete
            options={productos}
            getOptionLabel={o => `${o.codigo} - ${o.nombre}`}
            onChange={(_, v) => setForm(f => ({ ...f, productoId: v?.id ?? 0 }))}
            renderInput={params => <TextField {...params} label="Producto" fullWidth/>}/>
          <TextField label="Cantidad" type="number" value={form.cantidad}
            onChange={e => setForm(f => ({ ...f, cantidad: e.target.value }))} fullWidth/>
          <TextField label="Costo unitario (S/)" type="number" value={form.costoUnitario}
            onChange={e => setForm(f => ({ ...f, costoUnitario: e.target.value }))} fullWidth/>
          <TextField label="N° Guía / Remisión" value={form.numeroGuia}
            onChange={e => setForm(f => ({ ...f, numeroGuia: e.target.value }))} fullWidth/>
          <TextField label="Observación" value={form.observacion}
            onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth multiline rows={2}/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.productoId || !form.cantidad}>
            {saving ? <CircularProgress size={18}/> : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
'@

# ─── MovimientosPage ───────────────────────────────────────────────────────────
W 'pages\Inventario\MovimientosPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Pagination, Chip, Alert, CircularProgress, Typography,
  FormControl, InputLabel, Select, MenuItem
} from '@mui/material'
import PageHeader from '../../components/PageHeader'
import { inventarioApi } from '../../api/inventario'
import type { MovimientoStock } from '../../types'

const TIPOS = ['ENTRADA', 'AJUSTE_ENTRADA', 'SALIDA', 'SALIDA_ANULADA', 'MANTENIMIENTO', 'ABASTECIMIENTO', 'COMPRA']

const TIPO_COLOR: Record<string, 'success' | 'error' | 'warning' | 'info' | 'default'> = {
  ENTRADA: 'success', AJUSTE_ENTRADA: 'info', COMPRA: 'success',
  SALIDA: 'error', SALIDA_ANULADA: 'default', MANTENIMIENTO: 'warning', ABASTECIMIENTO: 'info'
}

export default function MovimientosPage() {
  const [rows, setRows] = useState<MovimientoStock[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [tipoFilter, setTipoFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const PAGE_SIZE = 30

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await inventarioApi.listarMovimientos(page, PAGE_SIZE, undefined, tipoFilter || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar movimientos') }
    finally { setLoading(false) }
  }, [page, tipoFilter])

  useEffect(() => { load() }, [load])

  const pages = Math.ceil(total / PAGE_SIZE)
  const esEntrada = (tipo: string) => ['ENTRADA', 'AJUSTE_ENTRADA', 'COMPRA'].includes(tipo)

  return (
    <>
      <PageHeader title="Movimientos de stock" subtitle={`${total} registros`}/>

      <Paper sx={{ mb: 2, p: 2 }}>
        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel>Tipo de movimiento</InputLabel>
          <Select value={tipoFilter} label="Tipo de movimiento"
            onChange={e => { setTipoFilter(e.target.value); setPage(1) }}>
            <MenuItem value="">Todos</MenuItem>
            {TIPOS.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
          </Select>
        </FormControl>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Fecha</TableCell>
              <TableCell>Producto</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell align="right">Cantidad</TableCell>
              <TableCell align="right">Stock anterior</TableCell>
              <TableCell align="right">Stock nuevo</TableCell>
              <TableCell>Referencia</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{new Date(r.fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}</TableCell>
                <TableCell>{r.productoNombre}</TableCell>
                <TableCell><Chip label={r.tipo} size="small" color={TIPO_COLOR[r.tipo] ?? 'default'} variant="outlined"/></TableCell>
                <TableCell align="right">
                  <Typography fontWeight={600} sx={{ color: esEntrada(r.tipo) ? '#2e7d32' : '#d32f2f' }}>
                    {esEntrada(r.tipo) ? '+' : '-'}{Math.abs(r.cantidad).toFixed(2)}
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>{r.stockAnterior?.toFixed(2) ?? '—'}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>{r.stockNuevo?.toFixed(2) ?? '—'}</TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{r.referencia ?? '—'}</TableCell>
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
    </>
  )
}
'@

Write-Host "Inventario pages done"
