$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── SolicitudesPage ───────────────────────────────────────────────────────────
W 'pages\Almacen\SolicitudesPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Tabs, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, List, ListItem, ListItemText, Divider, Badge
} from '@mui/material'
import { Visibility, CheckCircle, Cancel, LocalShipping } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import StatusChip from '../../components/StatusChip'
import { almacenApi } from '../../api/almacen'
import type { SolicitudResumen, SolicitudDetalle } from '../../types'
import { useAuth } from '../../context/AuthContext'

const ESTADOS = ['PENDIENTE', 'ACEPTADO', 'APROBADO', 'ENTREGADO', 'RECHAZADO', 'DEVUELTO']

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
  const [obsDialog, setObsDialog] = useState<{ id: number; accion: string } | null>(null)
  const [obs, setObs] = useState('')
  const [acting, setActing] = useState(false)
  const PAGE_SIZE = 20

  const estado = ESTADOS[tab]

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await almacenApi.listarSolicitudes(page, PAGE_SIZE, estado)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar solicitudes') }
    finally { setLoading(false) }
  }, [page, estado])

  useEffect(() => { load() }, [load])

  const verDetalle = async (id: number) => {
    try {
      const { data } = await almacenApi.obtenerSolicitud(id)
      setDetalle(data); setDlgOpen(true)
    } catch { setError('Error al cargar detalle') }
  }

  const ejecutarAccion = async () => {
    if (!obsDialog) return
    setActing(true)
    try {
      await almacenApi.transicionarSolicitud(obsDialog.id, {
        accion: obsDialog.accion,
        observacion: obs || undefined,
        usuarioId: user?.id ?? 0
      })
      setObsDialog(null); setObs(''); load()
    } catch { setError('Error al ejecutar acción') }
    finally { setActing(false) }
  }

  const puedeAceptar = estado === 'PENDIENTE'
  const puedeAprobar = estado === 'ACEPTADO'
  const puedeEntregar = estado === 'APROBADO'
  const puedeRechazar = estado === 'PENDIENTE' || estado === 'ACEPTADO'

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Solicitudes de almacén" subtitle={`${total} solicitudes`}/>

      <Paper sx={{ mb: 2 }}>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(1) }} variant="scrollable">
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
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" fontFamily="monospace">#{r.id}</Typography></TableCell>
                <TableCell>{new Date(r.fechaCreacion).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.trabajadorNombre}</TableCell>
                <TableCell>{r.carpetaNombre ?? '—'}</TableCell>
                <TableCell><StatusChip status={r.estado}/></TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{r.observacion ?? '—'}</TableCell>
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
                    <Tooltip title="Entregar">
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
        <DialogTitle>Solicitud #{detalle?.id}</DialogTitle>
        <DialogContent>
          {detalle && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Typography variant="body2"><b>Trabajador:</b> {detalle.trabajadorNombre}</Typography>
                <Typography variant="body2"><b>Carpeta:</b> {detalle.carpetaNombre ?? '—'}</Typography>
                <Typography variant="body2"><b>Estado:</b></Typography>
                <StatusChip status={detalle.estado}/>
              </Box>
              <List dense>
                {detalle.detalles?.map((d, i) => (
                  <>
                    {i > 0 && <Divider key={`d${i}`}/>}
                    <ListItem key={i} disablePadding sx={{ py: 0.5 }}>
                      <ListItemText
                        primary={d.productoNombre}
                        secondary={`Cantidad: ${d.cantidad} ${d.unidadMedida} ${d.observacion ? '— ' + d.observacion : ''}`}/>
                    </ListItem>
                  </>
                ))}
              </List>
              {detalle.historial && detalle.historial.length > 0 && (
                <>
                  <Typography variant="subtitle2">Historial</Typography>
                  <List dense>
                    {detalle.historial.map((h, i) => (
                      <ListItem key={i} disablePadding sx={{ py: 0.3 }}>
                        <ListItemText
                          primary={<><StatusChip status={h.estado}/> {h.observacion}</>}
                          secondary={new Date(h.fecha).toLocaleString('es-PE')}/>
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
      <Dialog open={!!obsDialog} onClose={() => setObsDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{obsDialog?.accion} solicitud #{obsDialog?.id}</DialogTitle>
        <DialogContent>
          <TextField label="Observación (opcional)" value={obs}
            onChange={e => setObs(e.target.value)} fullWidth multiline rows={3} sx={{ mt: 1 }}/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setObsDialog(null)}>Cancelar</Button>
          <Button variant="contained" onClick={ejecutarAccion} disabled={acting}>
            {acting ? <CircularProgress size={18}/> : 'Confirmar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
'@

# ─── SalidasPage ───────────────────────────────────────────────────────────────
W 'pages\Almacen\SalidasPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Autocomplete, Grid, Divider
} from '@mui/material'
import { Add, Block } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import ConfirmDialog from '../../components/ConfirmDialog'
import { almacenApi } from '../../api/almacen'
import { catalogoApi } from '../../api/catalogo'
import { personasApi } from '../../api/personas'
import type { Salida, Producto, Trabajador, Carpeta } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function SalidasPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<Salida[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [productos, setProductos] = useState<Producto[]>([])
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([])
  const [carpetas, setCarpetas] = useState<Carpeta[]>([])
  const [saving, setSaving] = useState(false)
  const [anularId, setAnularId] = useState<number | null>(null)
  const [form, setForm] = useState({
    carpetaId: 0, trabajadorId: 0, observacion: '',
    detalles: [{ productoId: 0, cantidad: '', observacion: '' }]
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
    catalogoApi.listarProductos(1, 200).then(r => setProductos(r.data.items))
    personasApi.listarTrabajadores(1, 200).then(r => setTrabajadores(r.data.items))
    personasApi.listarCarpetas(1, 200).then(r => setCarpetas(r.data.items))
  }, [])

  const addDetalle = () => setForm(f => ({
    ...f, detalles: [...f.detalles, { productoId: 0, cantidad: '', observacion: '' }]
  }))

  const updateDetalle = (i: number, key: string, val: unknown) => setForm(f => ({
    ...f, detalles: f.detalles.map((d, j) => j === i ? { ...d, [key]: val } : d)
  }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await almacenApi.registrarSalida({
        carpetaId: form.carpetaId || undefined,
        trabajadorId: form.trabajadorId,
        observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0,
        detalles: form.detalles.filter(d => d.productoId && d.cantidad).map(d => ({
          productoId: d.productoId, cantidad: +d.cantidad, observacion: d.observacion || undefined
        }))
      })
      setOpen(false)
      setForm({ carpetaId: 0, trabajadorId: 0, observacion: '', detalles: [{ productoId: 0, cantidad: '', observacion: '' }] })
      load()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? 'Error al registrar salida')
    } finally { setSaving(false) }
  }

  const handleAnular = async () => {
    if (!anularId) return
    try {
      await almacenApi.anularSalida(anularId, { usuarioId: user?.id ?? 0 })
      setAnularId(null); load()
    } catch { setError('Error al anular salida') }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Salidas de almacén" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => setOpen(true)}>Registrar salida</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>ID</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Trabajador</TableCell>
              <TableCell>Carpeta</TableCell>
              <TableCell align="right">Items</TableCell>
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
                <TableCell>{r.trabajadorNombre}</TableCell>
                <TableCell>{r.carpetaNombre ?? '—'}</TableCell>
                <TableCell align="right">{r.totalItems}</TableCell>
                <TableCell>
                  <Chip label={r.estado} size="small"
                    color={r.estado === 'ACTIVA' ? 'success' : 'default'}
                    variant={r.estado === 'ACTIVA' ? 'filled' : 'outlined'}/>
                </TableCell>
                <TableCell align="center">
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
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <Autocomplete options={trabajadores} getOptionLabel={o => o.nombre}
                onChange={(_, v) => setForm(f => ({ ...f, trabajadorId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Trabajador" fullWidth/>}/>
            </Grid>
            <Grid item xs={6}>
              <Autocomplete options={carpetas} getOptionLabel={o => o.nombre}
                onChange={(_, v) => setForm(f => ({ ...f, carpetaId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Carpeta (opcional)" fullWidth/>}/>
            </Grid>
            <Grid item xs={12}>
              <TextField label="Observación" value={form.observacion}
                onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
            </Grid>
          </Grid>

          <Divider/>
          <Typography variant="subtitle2">Ítems</Typography>

          {form.detalles.map((d, i) => (
            <Grid container spacing={1} key={i} alignItems="center">
              <Grid item xs={6}>
                <Autocomplete options={productos} getOptionLabel={o => `${o.codigo} - ${o.nombre}`}
                  onChange={(_, v) => updateDetalle(i, 'productoId', v?.id ?? 0)}
                  renderInput={p => <TextField {...p} label="Producto" size="small" fullWidth/>}/>
              </Grid>
              <Grid item xs={3}>
                <TextField label="Cantidad" type="number" size="small" value={d.cantidad}
                  onChange={e => updateDetalle(i, 'cantidad', e.target.value)} fullWidth/>
              </Grid>
              <Grid item xs={3}>
                <TextField label="Obs." size="small" value={d.observacion}
                  onChange={e => updateDetalle(i, 'observacion', e.target.value)} fullWidth/>
              </Grid>
            </Grid>
          ))}
          <Button size="small" onClick={addDetalle} sx={{ alignSelf: 'flex-start' }}>+ Agregar ítem</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.trabajadorId || form.detalles.every(d => !d.productoId || !d.cantidad)}>
            {saving ? <CircularProgress size={18}/> : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!anularId} title="Anular salida"
        message={`¿Deseas anular la salida #${anularId}? El stock será devuelto.`}
        onConfirm={handleAnular} onCancel={() => setAnularId(null)}/>
    </>
  )
}
'@

Write-Host "Almacen pages done"
