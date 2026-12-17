import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Autocomplete, Grid, Divider
} from '@mui/material'
import { Add, Block, Visibility } from '@mui/icons-material'
import DetalleDialog from '../../components/DetalleDialog'
import StatusChip from '../../components/StatusChip'
import { mensajeError } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import ConfirmDialog from '../../components/ConfirmDialog'
import ProductoAutocomplete from '../../components/ProductoAutocomplete'
import { almacenApi } from '../../api/almacen'
import { personasApi } from '../../api/personas'
import type { Salida, Trabajador, Carpeta } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function SalidasPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<Salida[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([])
  const [carpetas, setCarpetas] = useState<Carpeta[]>([])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [verId, setVerId] = useState<number | null>(null)
  const [anularId, setAnularId] = useState<number | null>(null)
  const [form, setForm] = useState({
    carpetaId: 0, trabajadorId: 0, observacion: '',
    detalles: [{ productoId: 0, cantidad: ''}]
  })
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await almacenApi.listarSalidas(page, PAGE_SIZE)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar salidas') }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    personasApi.listarTrabajadores(1, 200).then(r => setTrabajadores(r.data.items ?? [])).catch(() => {})
    personasApi.listarCarpetas(1, 200).then(r => setCarpetas(r.data.items ?? [])).catch(() => {})
  }, [])

  const addDetalle = () => setForm(f => ({
    ...f, detalles: [...f.detalles, { productoId: 0, cantidad: ''}]
  }))

  const updateDetalle = (i: number, key: string, val: unknown) => setForm(f => ({
    ...f, detalles: f.detalles.map((d, j) => j === i ? { ...d, [key]: val } : d)
  }))

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      await almacenApi.registrarSalida({
        carpetaId: form.carpetaId || undefined,
        trabajadorId: form.trabajadorId,
        observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0,
        detalles: form.detalles.filter(d => d.productoId && d.cantidad).map(d => ({
          productoId: d.productoId, cantidad: +d.cantidad
        }))
      })
      setOpen(false)
      setForm({ carpetaId: 0, trabajadorId: 0, observacion: '', detalles: [{ productoId: 0, cantidad: ''}] })
      load()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'Error al registrar salida'))
    } finally { setSaving(false) }
  }

  const handleAnular = async () => {
    if (!anularId) return
    try {
      await almacenApi.anularSalida(anularId)
      setAnularId(null); load()
    } catch (e: unknown) { setAnularId(null); setError(mensajeError(e, 'No se pudo anular la salida')) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Salidas de almacén" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => { setFormError(''); setOpen(true) }}>Registrar salida</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>N°</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Trabajador</TableCell>
              <TableCell>Carpeta</TableCell>
              <TableCell>Observación</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={7}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" >{r.id}</Typography></TableCell>
                <TableCell>{new Date(r.fechaSalida).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.trabajadorNombre ?? '—'}</TableCell>
                <TableCell>{r.carpetaNombre ?? '—'}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.observacion || '—'}</TableCell>
                <TableCell>
                  <StatusChip estado={r.estado}/>
                </TableCell>
                <TableCell align="center">
                  <Tooltip title="Ver detalle">
                    <IconButton size="small" onClick={() => setVerId(r.id)}><Visibility fontSize="small"/></IconButton>
                  </Tooltip>
                  {r.estado === 'ACTIVA' && (
                    <Tooltip title="Anular salida">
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
        <DialogTitle>Registrar salida</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <Grid container spacing={2}>
            <Grid size={6}>
              <Autocomplete options={trabajadores} getOptionLabel={o => o.nombre}
                onChange={(_, v) => setForm(f => ({ ...f, trabajadorId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Trabajador" fullWidth/>}/>
            </Grid>
            <Grid size={6}>
              <Autocomplete options={carpetas} getOptionLabel={o => o.nombre}
                onChange={(_, v) => setForm(f => ({ ...f, carpetaId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Carpeta (opcional)" fullWidth/>}/>
            </Grid>
            <Grid size={12}>
              <TextField label="Observación" value={form.observacion}
                onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
            </Grid>
          </Grid>

          <Divider/>
          <Typography variant="subtitle2">Productos que salen</Typography>

          {form.detalles.map((d, i) => (
            <Grid container spacing={1} key={i} alignItems="center">
              <Grid size={9}>
                <ProductoAutocomplete size="small" value={d.productoId}
                  onChange={(id) => updateDetalle(i, 'productoId', id)}/>
              </Grid>
              <Grid size={3}>
                <TextField label="Cantidad" type="number" size="small" value={d.cantidad}
                  onChange={e => updateDetalle(i, 'cantidad', e.target.value)} fullWidth/>
              </Grid>
            </Grid>
          ))}
          <Button size="small" onClick={addDetalle} sx={{ alignSelf: 'flex-start' }}>+ Agregar otro producto</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.trabajadorId || form.detalles.every(d => !d.productoId || !d.cantidad)}>
            {saving ? <CircularProgress size={18}/> : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>

      <DetalleDialog url={verId ? `/salidas/${verId}` : null} titulo={`Salida N° ${verId ?? ''}`} onClose={() => setVerId(null)}/>

      <ConfirmDialog
        open={!!anularId} title="Anular salida"
        message={`¿Deseas anular la salida N° ${anularId}? Los productos volverán al stock.`}
        onConfirm={handleAnular} onCancel={() => setAnularId(null)}/>
    </>
  )
}


