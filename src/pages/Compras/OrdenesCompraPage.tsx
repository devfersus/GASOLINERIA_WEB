import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, Pagination, CircularProgress, Alert, Typography,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Grid, Autocomplete, Divider, IconButton, Tooltip
} from '@mui/material'
import { Add, Block, Visibility } from '@mui/icons-material'
import DetalleDialog from '../../components/DetalleDialog'
import StatusChip from '../../components/StatusChip'
import { mensajeError, soles } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import ConfirmDialog from '../../components/ConfirmDialog'
import ProductoAutocomplete from '../../components/ProductoAutocomplete'
import { comprasApi } from '../../api/compras'
import { personasApi } from '../../api/personas'
import type { CompraResumen, Proveedor, RequerimientoResumen } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function OrdenesCompraPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<CompraResumen[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [proveedores, setProveedores] = useState<Proveedor[]>([])
  const [requerimientos, setRequerimientos] = useState<RequerimientoResumen[]>([])
  const [formError, setFormError] = useState('')
  const [verId, setVerId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [anularId, setAnularId] = useState<number | null>(null)
  const [form, setForm] = useState({
    proveedorId: 0, requerimientoId: 0, numeroFactura: '', observacion: '',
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
    personasApi.listarProveedores(1, 200).then(r => setProveedores(r.data.items ?? [])).catch(() => {})
    comprasApi.listarRequerimientos(1, 100, 'APROBADO').then(r => setRequerimientos(r.data.items ?? [])).catch(() => {})
  }, [])

  const addDetalle = () => setForm(f => ({
    ...f, detalles: [...f.detalles, { productoId: 0, cantidad: '', costoUnitario: '' }]
  }))
  const updDet = (i: number, k: string, v: unknown) => setForm(f => ({
    ...f, detalles: f.detalles.map((d, j) => j === i ? { ...d, [k]: v } : d)
  }))

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      await comprasApi.registrarCompra({
        proveedorId: form.proveedorId || undefined,
        requerimientoId: form.requerimientoId || undefined,
        numeroFactura: form.numeroFactura || undefined,
        observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0,
        detalles: form.detalles.filter(d => d.productoId && d.cantidad).map(d => ({
          productoId: d.productoId, cantidad: +d.cantidad,
          costoUnitario: d.costoUnitario ? +d.costoUnitario : undefined
        }))
      })
      setOpen(false)
      setForm({ proveedorId: 0, requerimientoId: 0, numeroFactura: '', observacion: '', detalles: [{ productoId: 0, cantidad: '', costoUnitario: '' }] })
      load()
    } catch (e: unknown) { setFormError(mensajeError(e, 'No se pudo registrar la compra')) }
    finally { setSaving(false) }
  }

  const anular = async () => {
    if (!anularId) return
    try { await comprasApi.anularCompra(anularId); setAnularId(null); load() }
    catch (e: unknown) { setAnularId(null); setError(mensajeError(e, 'No se pudo anular la compra')) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Compras" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => { setFormError(''); setOpen(true) }}>Registrar compra</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>N°</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Proveedor</TableCell>
              <TableCell>N° de factura</TableCell>
              <TableCell align="right">Productos</TableCell>
              <TableCell align="right">Costo total</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={8}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" >{r.id}</Typography></TableCell>
                <TableCell>{new Date(r.fecha).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.proveedorNombre ?? '—'}</TableCell>
                <TableCell>{r.numeroFactura || '—'}</TableCell>
                <TableCell align="right">{r.totalItems || '—'}</TableCell>
                <TableCell align="right">{r.costoTotal ? soles(r.costoTotal) : '—'}</TableCell>
                <TableCell>
                  <StatusChip estado={r.estado}/>
                </TableCell>
                <TableCell align="center">
                  <Tooltip title="Ver detalle">
                    <IconButton size="small" onClick={() => setVerId(r.id)}><Visibility fontSize="small"/></IconButton>
                  </Tooltip>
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
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <Grid container spacing={2}>
            <Grid size={6}>
              <Autocomplete options={proveedores} getOptionLabel={o => o.nombre} getOptionKey={o => o.id}
                onChange={(_, v) => setForm(f => ({ ...f, proveedorId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Proveedor (opcional)" fullWidth/>}/>
            </Grid>
            <Grid size={6}>
              <TextField label="N° de factura o boleta (opcional)" value={form.numeroFactura}
                onChange={e => setForm(f => ({ ...f, numeroFactura: e.target.value }))} fullWidth/>
            </Grid>
            <Grid size={12}>
              <Autocomplete options={requerimientos} noOptionsText="No hay requerimientos aprobados"
                getOptionLabel={o => `N° ${o.id} — ${new Date(o.fechaCreacion).toLocaleDateString('es-PE')} — ${o.observacion || 'sin observación'}`}
                onChange={(_, v) => setForm(f => ({ ...f, requerimientoId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Requerimiento que se atiende (opcional)" fullWidth/>}/>
            </Grid>
            <Grid size={12}>
              <TextField label="Observación" value={form.observacion}
                onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
            </Grid>
          </Grid>
          <Divider/>
          <Typography variant="subtitle2">Productos</Typography>
          {form.detalles.map((d, i) => (
            <Grid container spacing={1} key={i}>
              <Grid size={6}>
                <ProductoAutocomplete size="small" value={d.productoId}
                  onChange={(id) => updDet(i, 'productoId', id)}/>
              </Grid>
              <Grid size={3}>
                <TextField label="Cantidad" type="number" size="small" value={d.cantidad}
                  onChange={e => updDet(i, 'cantidad', e.target.value)} fullWidth/>
              </Grid>
              <Grid size={3}>
                <TextField label="Costo unitario (S/)" type="number" size="small" value={d.costoUnitario}
                  onChange={e => updDet(i, 'costoUnitario', e.target.value)} fullWidth/>
              </Grid>
            </Grid>
          ))}
          <Button size="small" onClick={addDetalle} sx={{ alignSelf: 'flex-start' }}>+ Agregar otro producto</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || form.detalles.every(d => !d.productoId || !d.cantidad)}>
            {saving ? <CircularProgress size={18}/> : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>

      <DetalleDialog url={verId ? `/compras/${verId}` : null} titulo={`Compra N° ${verId ?? ''}`} onClose={() => setVerId(null)}
        textoSinProductos="Esta compra se registró antes de guardar sus productos"/>

      <ConfirmDialog open={!!anularId} title="Anular compra"
        message={`¿Deseas anular la compra N° ${anularId}? Los productos que ingresaron se descontarán del stock.`}
        onConfirm={anular} onCancel={() => setAnularId(null)}/>
    </>
  )
}

