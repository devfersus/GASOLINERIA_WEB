import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Tabs, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Divider
} from '@mui/material'
import { Add, CheckCircle, Block, Visibility } from '@mui/icons-material'
import DetalleDialog from '../../components/DetalleDialog'
import { etiqueta, mensajeError } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import ConfirmDialog from '../../components/ConfirmDialog'
import ProductoAutocomplete from '../../components/ProductoAutocomplete'
import { comprasApi } from '../../api/compras'
import type { RequerimientoResumen } from '../../types'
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
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [verId, setVerId] = useState<number | null>(null)
  const [aprobarId, setAprobarId] = useState<number | null>(null)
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

  const addDetalle = () => setForm(f => ({
    ...f, detalles: [...f.detalles, { productoId: 0, cantidadRequerida: '', observacion: '' }]
  }))
  const updDetalle = (i: number, k: string, v: unknown) => setForm(f => ({
    ...f, detalles: f.detalles.map((d, j) => j === i ? { ...d, [k]: v } : d)
  }))

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      await comprasApi.crearRequerimiento({
        observacion: form.observacion || undefined,
        solicitanteId: user?.id ?? 0,
        detalles: form.detalles.filter(d => d.productoId && d.cantidadRequerida).map(d => ({
          productoId: d.productoId, cantidad: +d.cantidadRequerida,
          observacion: d.observacion || undefined
        }))
      })
      setOpen(false)
      setForm({ observacion: '', detalles: [{ productoId: 0, cantidadRequerida: '', observacion: '' }] })
      load()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'Error al crear requerimiento'))
    } finally { setSaving(false) }
  }

  const aprobar = async () => {
    if (!aprobarId) return
    try {
      await comprasApi.aprobarRequerimiento(aprobarId, { usuarioId: user?.id ?? 0 })
      setAprobarId(null); load()
    } catch (e: unknown) { setAprobarId(null); setError(mensajeError(e, 'No se pudo aprobar')) }
  }

  const anular = async () => {
    if (!anularId) return
    try {
      await comprasApi.anularRequerimiento(anularId)
      setAnularId(null); load()
    } catch (e: unknown) { setAnularId(null); setError(mensajeError(e, 'No se pudo anular')) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Requerimientos de compra" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => { setFormError(''); setOpen(true) }}>Nuevo requerimiento</Button>}/>

      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(1) }}>
          {ESTADOS.map(e => <Tab key={e} label={etiqueta(e)}/>)}
        </Tabs>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>N°</TableCell>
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
            ) : rows.length === 0 ? <FilaVacia cols={6}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" >{r.id}</Typography></TableCell>
                <TableCell>{new Date(r.fechaCreacion).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.usuarioNombre ?? '—'}</TableCell>
                <TableCell><StatusChip estado={r.estado}/></TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{r.observacion ?? '—'}</TableCell>
                <TableCell align="center">
                  <Tooltip title="Ver detalle">
                    <IconButton size="small" onClick={() => setVerId(r.id)}><Visibility fontSize="small"/></IconButton>
                  </Tooltip>
                  {r.estado === 'PENDIENTE' && (
                    <>
                      <Tooltip title="Aprobar">
                        <IconButton size="small" color="success" onClick={() => setAprobarId(r.id)}>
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
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <TextField label="Observación" value={form.observacion}
            onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
          <Divider/>
          <Typography variant="subtitle2">Productos requeridos</Typography>
          {form.detalles.map((d, i) => (
            <Grid container spacing={1} key={i}>
              <Grid size={6}>
                <ProductoAutocomplete size="small" value={d.productoId}
                  onChange={(id) => updDetalle(i, 'productoId', id)}/>
              </Grid>
              <Grid size={3}>
                <TextField label="Cantidad" type="number" size="small" value={d.cantidadRequerida}
                  onChange={e => updDetalle(i, 'cantidadRequerida', e.target.value)} fullWidth/>
              </Grid>
              <Grid size={3}>
                <TextField label="Nota" size="small" value={d.observacion}
                  onChange={e => updDetalle(i, 'observacion', e.target.value)} fullWidth/>
              </Grid>
            </Grid>
          ))}
          <Button size="small" onClick={addDetalle} sx={{ alignSelf: 'flex-start' }}>+ Agregar otro producto</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || form.detalles.every(d => !d.productoId || !d.cantidadRequerida)}>
            {saving ? <CircularProgress size={18}/> : 'Crear'}
          </Button>
        </DialogActions>
      </Dialog>

      <DetalleDialog url={verId ? `/requerimientos/${verId}` : null} titulo={`Requerimiento N° ${verId ?? ''}`} onClose={() => setVerId(null)}/>

      <ConfirmDialog open={!!aprobarId} title="Aprobar requerimiento"
        message={`¿Deseas aprobar el requerimiento N° ${aprobarId}? Después ya no se podrá modificar.`} confirmLabel="Aprobar"
        onConfirm={aprobar} onCancel={() => setAprobarId(null)}/>

      <ConfirmDialog open={!!anularId} title="Anular requerimiento"
        message={`¿Deseas anular el requerimiento N° ${anularId}?`}
        onConfirm={anular} onCancel={() => setAnularId(null)}/>
    </>
  )
}


