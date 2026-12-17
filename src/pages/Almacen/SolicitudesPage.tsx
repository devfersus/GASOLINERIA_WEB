import { Fragment, useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Tabs, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, List, ListItem, ListItemText, Divider, Autocomplete, Grid
} from '@mui/material'
import { Visibility, CheckCircle, Cancel, LocalShipping, Add, Undo } from '@mui/icons-material'
import { etiqueta, mensajeError, numero } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import ProductoAutocomplete from '../../components/ProductoAutocomplete'
import { almacenApi } from '../../api/almacen'
import { personasApi } from '../../api/personas'
import type { SolicitudResumen, SolicitudDetalle, Trabajador, Carpeta } from '../../types'
import { useAuth } from '../../context/AuthContext'

const ESTADOS = ['PENDIENTE', 'ACEPTADO', 'APROBADO', 'ENTREGADO', 'RECHAZADO', 'DEVUELTO']

const textoEstado = (e: string) => e === 'APROBADO' ? 'Aprobada' : etiqueta(e)

// Que pasa al confirmar cada accion
const ACCIONES: Record<string, { titulo: string; explicacion: string }> = {
  Aceptar:  { titulo: 'Aceptar',  explicacion: 'La solicitud pasará a "Aceptada" y quedará lista para aprobarse.' },
  Aprobar:  { titulo: 'Aprobar',  explicacion: 'La solicitud pasará a "Aprobada" y quedará lista para entregarse.' },
  Entregar: { titulo: 'Entregar', explicacion: 'Los productos salen del almacén y se descuentan del stock.' },
  Rechazar: { titulo: 'Rechazar', explicacion: 'La solicitud quedará rechazada y no se podrá entregar.' },
  Devolver: { titulo: 'Registrar devolución de', explicacion: 'Los productos regresan al almacén y se suman al stock.' },
}

export default function SolicitudesPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState(0)
  const [rows, setRows] = useState<SolicitudResumen[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [detalle, setDetalle] = useState<SolicitudDetalle | null>(null)
  const [dlgOpen, setDlgOpen] = useState(false)
  const [accionError, setAccionError] = useState('')
  const [obsDialog, setObsDialog] = useState<{ id: number; accion: string } | null>(null)
  const [acting, setActing] = useState(false)
  // Nueva solicitud
  const [crearOpen, setCrearOpen] = useState(false)
  const [crearSaving, setCrearSaving] = useState(false)
  const [crearError, setCrearError] = useState('')
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([])
  const [carpetas, setCarpetas] = useState<Carpeta[]>([])
  const [crearForm, setCrearForm] = useState({
    carpetaId: 0, trabajadorId: 0, observacion: '',
    detalles: [{ productoId: 0, cantidad: '' }] as { productoId: number; cantidad: string }[]
  })
  const PAGE_SIZE = 20

  const estado = ESTADOS[tab] as import('../../types').EstadoSolicitud

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await almacenApi.listarSolicitudes(page, PAGE_SIZE, estado)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar solicitudes') }
    finally { setLoading(false) }
  }, [page, estado])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    personasApi.listarTrabajadores(1, 200).then(r => setTrabajadores(r.data.items ?? [])).catch(() => {})
    personasApi.listarCarpetas(1, 200).then(r => setCarpetas(r.data.items ?? [])).catch(() => {})
  }, [])

  const openCrear = () => {
    setCrearForm({ carpetaId: 0, trabajadorId: 0, observacion: '', detalles: [{ productoId: 0, cantidad: '' }] })
    setCrearError('')
    setCrearOpen(true)
  }

  const addCrearDetalle = () => setCrearForm(f => ({
    ...f, detalles: [...f.detalles, { productoId: 0, cantidad: '' }]
  }))

  const updCrearDetalle = (i: number, k: string, v: unknown) => setCrearForm(f => ({
    ...f, detalles: f.detalles.map((d, j) => j === i ? { ...d, [k]: v } : d)
  }))

  const handleCrearSave = async () => {
    setCrearSaving(true); setCrearError('')
    try {
      await almacenApi.crearSolicitud({
        carpetaId: crearForm.carpetaId,
        trabajadorId: crearForm.trabajadorId,
        observacion: crearForm.observacion || undefined,
        detalles: crearForm.detalles.filter(d => d.productoId && d.cantidad).map(d => ({
          productoId: d.productoId, cantidad: +d.cantidad
        }))
      })
      setCrearOpen(false); load()
    } catch (e: unknown) {
      setCrearError(mensajeError(e, 'Error al crear solicitud'))
    } finally { setCrearSaving(false) }
  }

  const verDetalle = async (id: number) => {
    try {
      const { data } = await almacenApi.obtenerSolicitud(id)
      setDetalle(data); setDlgOpen(true)
    } catch { setError('Error al cargar detalle') }
  }

  const ejecutarAccion = async () => {
    if (!obsDialog) return
    setActing(true); setAccionError('')
    try {
      await almacenApi.transicionarSolicitud(obsDialog.id, {
        accion: obsDialog.accion,
        usuarioId: user?.id ?? 0
      })
      setObsDialog(null); load()
    } catch (e: unknown) { setAccionError(mensajeError(e, 'No se pudo completar la acción')) }
    finally { setActing(false) }
  }

  const puedeAceptar = estado === 'PENDIENTE'
  const puedeAprobar = estado === 'ACEPTADO'
  const puedeEntregar = estado === 'APROBADO'
  const puedeRechazar = estado === 'PENDIENTE' || estado === 'ACEPTADO'
  const puedeDevolver = estado === 'ENTREGADO'

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Solicitudes de almacén" subtitle={`${total} solicitudes`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={openCrear}>Nueva solicitud</Button>}/>

      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(1) }} variant="scrollable">
          {ESTADOS.map(e => <Tab key={e} label={textoEstado(e)}/>)}
        </Tabs>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>N°</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Trabajador</TableCell>
              <TableCell>Carpeta</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Observación</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={7}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" >{r.id}</Typography></TableCell>
                <TableCell>{new Date(r.fechaCreacion).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.nombreTrabajador ?? '—'}</TableCell>
                <TableCell>{r.nombreCarpeta ?? '—'}</TableCell>
                <TableCell><StatusChip estado={r.estado} texto={textoEstado(r.estado)}/></TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{r.observacion || '—'}</TableCell>
                <TableCell align="center">
                  <Tooltip title="Ver detalle">
                    <IconButton size="small" onClick={() => verDetalle(r.id)}><Visibility fontSize="small"/></IconButton>
                  </Tooltip>
                  {puedeAceptar && (
                    <Tooltip title="Aceptar">
                      <IconButton size="small" color="primary"
                        onClick={() => setObsDialog({ id: r.id, accion: 'Aceptar' })}>
                        <CheckCircle fontSize="small"/>
                      </IconButton>
                    </Tooltip>
                  )}
                  {puedeAprobar && (
                    <Tooltip title="Aprobar">
                      <IconButton size="small" color="success"
                        onClick={() => setObsDialog({ id: r.id, accion: 'Aprobar' })}>
                        <CheckCircle fontSize="small"/>
                      </IconButton>
                    </Tooltip>
                  )}
                  {puedeEntregar && (
                    <Tooltip title="Entregar productos">
                      <IconButton size="small" color="success"
                        onClick={() => setObsDialog({ id: r.id, accion: 'Entregar' })}>
                        <LocalShipping fontSize="small"/>
                      </IconButton>
                    </Tooltip>
                  )}
                  {puedeRechazar && (
                    <Tooltip title="Rechazar">
                      <IconButton size="small" color="error"
                        onClick={() => setObsDialog({ id: r.id, accion: 'Rechazar' })}>
                        <Cancel fontSize="small"/>
                      </IconButton>
                    </Tooltip>
                  )}
                  {puedeDevolver && (
                    <Tooltip title="Registrar devolución">
                      <IconButton size="small" color="warning"
                        onClick={() => setObsDialog({ id: r.id, accion: 'Devolver' })}>
                        <Undo fontSize="small"/>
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

      {/* Detalle dialog */}
      <Dialog open={dlgOpen} onClose={() => setDlgOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Solicitud N° {detalle?.id}</DialogTitle>
        <DialogContent>
          {detalle && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Typography variant="body2"><b>Trabajador:</b> {detalle.trabajadorNombre}</Typography>
                <Typography variant="body2"><b>Carpeta:</b> {detalle.carpetaNombre ?? '—'}</Typography>
                <Typography variant="body2"><b>Estado:</b></Typography>
                <StatusChip estado={detalle.estado} texto={textoEstado(detalle.estado)}/>
              </Box>
              {detalle.observacion && <Typography variant="body2"><b>Observación:</b> {detalle.observacion}</Typography>}
              <Typography variant="subtitle2">Productos</Typography>
              <List dense disablePadding>
                {detalle.detalles?.map((d, i) => (
                  <Fragment key={i}>
                    {i > 0 && <Divider/>}
                    <ListItem disablePadding sx={{ py: 0.5 }}>
                      <ListItemText
                        primary={d.productoNombre}
                        secondary={`Cantidad: ${numero(d.cantidad)} ${(d.unidadMedida ?? '').toLowerCase()}`}/>
                    </ListItem>
                  </Fragment>
                ))}
              </List>
              {detalle.historial && detalle.historial.length > 0 && (
                <>
                  <Typography variant="subtitle2">Qué pasó con esta solicitud</Typography>
                  <List dense>
                    {detalle.historial.map((h, i) => (
                      <ListItem key={i} disablePadding sx={{ py: 0.3 }}>
                        <ListItemText
                          primary={<StatusChip estado={h.estado} texto={textoEstado(h.estado)}/>}
                          secondary={`${new Date(h.fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}${h.usuarioNombre ? ' — por ' + h.usuarioNombre : ''}`}/>
                      </ListItem>
                    ))}
                  </List>
                </>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setDlgOpen(false)}>Cerrar</Button></DialogActions>
      </Dialog>

      {/* Acción dialog */}
      <Dialog open={!!obsDialog} onClose={() => { setObsDialog(null); setAccionError('') }} maxWidth="xs" fullWidth>
        <DialogTitle>{ACCIONES[obsDialog?.accion ?? '']?.titulo} solicitud N° {obsDialog?.id}</DialogTitle>
        <DialogContent>
          {accionError && <Alert severity="error" sx={{ mb: 2 }}>{accionError}</Alert>}
          <Typography>{ACCIONES[obsDialog?.accion ?? '']?.explicacion}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setObsDialog(null); setAccionError('') }}>Cancelar</Button>
          <Button variant="contained" onClick={ejecutarAccion} disabled={acting}>
            {acting ? <CircularProgress size={18}/> : 'Confirmar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Crear solicitud dialog */}
      <Dialog open={crearOpen} onClose={() => setCrearOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Nueva solicitud</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          {crearError && <Alert severity="error" onClose={() => setCrearError('')}>{crearError}</Alert>}
          <Grid container spacing={2}>
            <Grid size={6}>
              <Autocomplete options={carpetas} getOptionLabel={o => o.nombre}
                onChange={(_, v) => setCrearForm(f => ({ ...f, carpetaId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Carpeta" fullWidth/>}/>
            </Grid>
            <Grid size={6}>
              <Autocomplete options={trabajadores} getOptionLabel={o => o.nombre}
                onChange={(_, v) => setCrearForm(f => ({ ...f, trabajadorId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Trabajador" fullWidth/>}/>
            </Grid>
            <Grid size={12}>
              <TextField label="Observación" value={crearForm.observacion}
                onChange={e => setCrearForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
            </Grid>
          </Grid>
          <Divider/>
          <Typography variant="subtitle2">Productos solicitados</Typography>
          {crearForm.detalles.map((d, i) => (
            <Grid container spacing={1} key={i}>
              <Grid size={9}>
                <ProductoAutocomplete size="small" value={d.productoId}
                  onChange={(id) => updCrearDetalle(i, 'productoId', id)}/>
              </Grid>
              <Grid size={3}>
                <TextField label="Cantidad" type="number" size="small" value={d.cantidad}
                  onChange={e => updCrearDetalle(i, 'cantidad', e.target.value)} fullWidth/>
              </Grid>
            </Grid>
          ))}
          <Button size="small" onClick={addCrearDetalle} sx={{ alignSelf: 'flex-start' }}>+ Agregar otro producto</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCrearOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCrearSave}
            disabled={crearSaving || !crearForm.carpetaId || !crearForm.trabajadorId || crearForm.detalles.every(d => !d.productoId || !d.cantidad)}>
            {crearSaving ? <CircularProgress size={18}/> : 'Crear solicitud'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}


