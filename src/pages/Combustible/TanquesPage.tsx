import { useState, useEffect, useCallback } from 'react'
import {
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, IconButton,
  Tooltip, CircularProgress, Alert, TextField, Dialog, DialogTitle, DialogContent, DialogActions,
  Chip, Typography, InputAdornment
} from '@mui/material'
import { Add, Edit, Delete } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import FilaVacia from '../../components/FilaVacia'
import ConfirmDialog from '../../components/ConfirmDialog'
import ProductoAutocomplete from '../../components/ProductoAutocomplete'
import { combustibleApi } from '../../api/combustible'
import type { EstadoTanque } from '../../types'
import { mensajeError, numero } from '../../utils/textos'

const EMPTY = { nombre: '', productoId: 0, capacidadTotal: '', alertaPct: '25' }

export default function TanquesPage() {
  const [rows, setRows] = useState<EstadoTanque[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editando, setEditando] = useState<EstadoTanque | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [eliminar, setEliminar] = useState<EstadoTanque | null>(null)
  const [eliminando, setEliminando] = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setRows((await combustibleApi.estadoTanques()).data) }
    catch (e: unknown) { setError(mensajeError(e, 'No se pudieron cargar los tanques')) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const handleOpen = async (row?: EstadoTanque) => {
    if (row) {
      try {
        const { data: t } = await combustibleApi.obtenerTanque(row.tanqueId)
        setForm({
          nombre: t.nombre, productoId: t.productoId,
          capacidadTotal: String(t.capacidadTotal), alertaPct: String(t.alertaPct ?? 0)
        })
        setEditando(t); setError('')
      } catch (e: unknown) { setError(mensajeError(e, 'No se pudo abrir el tanque')); return }
    } else {
      setForm(EMPTY); setEditando(null)
    }
    setFormError(''); setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      const datos = {
        nombre: form.nombre.trim(), productoId: form.productoId,
        capacidadTotal: +form.capacidadTotal, alertaPct: form.alertaPct === '' ? undefined : +form.alertaPct
      }
      if (editando) await combustibleApi.actualizarTanque(editando.tanqueId, datos)
      else await combustibleApi.crearTanque(datos)
      setOpen(false); load()
    } catch (e: unknown) { setFormError(mensajeError(e, 'No se pudo guardar el tanque')) }
    finally { setSaving(false) }
  }

  const handleEliminar = async () => {
    if (!eliminar) return
    setEliminando(true)
    try { await combustibleApi.eliminarTanque(eliminar.tanqueId); await load() }
    catch (e: unknown) { setError(mensajeError(e, 'No se pudo eliminar el tanque')) }
    finally { setEliminando(false); setEliminar(null) }
  }

  const productoFijo = !!editando && (editando.totalEntregas ?? 0) > 0

  return (
    <>
      <PageHeader title="Tanques de combustible" subtitle={`${rows.length} ${rows.length === 1 ? 'tanque' : 'tanques'}`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo tanque</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Nombre</TableCell>
              <TableCell>Combustible</TableCell>
              <TableCell align="right">Capacidad</TableCell>
              <TableCell align="right">Hay ahora</TableCell>
              <TableCell align="right">Avisar desde</TableCell>
              <TableCell>Nivel</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={7} texto="Todavía no hay tanques"/> : rows.map(t => (
              <TableRow key={t.tanqueId} hover>
                <TableCell sx={{ fontWeight: 600 }}>{t.nombre}</TableCell>
                <TableCell>{t.productoNombre ?? '—'}</TableCell>
                <TableCell align="right">{numero(t.capacidadTotal, 1)} gal</TableCell>
                <TableCell align="right">{numero(t.stockActual, 1)} gal</TableCell>
                <TableCell align="right">{numero(t.alertaPct)} %</TableCell>
                <TableCell>
                  <Chip size="small" label={`${t.nivelBajo ? 'Bajo' : 'Bien'}: ${numero(t.porcentajeOcupado, 1)} %`}
                    color={t.nivelBajo ? 'error' : 'success'} variant={t.nivelBajo ? 'filled' : 'outlined'}/>
                </TableCell>
                <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                  <Tooltip title="Editar">
                    <IconButton size="small" onClick={() => handleOpen(t)}><Edit fontSize="small"/></IconButton>
                  </Tooltip>
                  <Tooltip title="Eliminar">
                    <IconButton size="small" color="error" onClick={() => setEliminar(t)}><Delete fontSize="small"/></IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editando ? 'Editar tanque' : 'Nuevo tanque'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <TextField label="Nombre del tanque" value={form.nombre} autoFocus fullWidth
            slotProps={{ htmlInput: { maxLength: 80 } }}
            onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}/>
          <ProductoAutocomplete label="Combustible que guarda (escribe para buscar)" value={form.productoId} disabled={productoFijo}
            onChange={id => setForm(f => ({ ...f, productoId: id }))}/>
          {productoFijo && (
            <Typography variant="caption" color="text.secondary" sx={{ mt: -1 }}>
              No se puede cambiar porque el tanque ya tiene entregas registradas.
            </Typography>
          )}
          <TextField label="Capacidad total" type="number" value={form.capacidadTotal} fullWidth
            slotProps={{ input: { endAdornment: <InputAdornment position="end">galones</InputAdornment> } }}
            onChange={e => setForm(f => ({ ...f, capacidadTotal: e.target.value }))}/>
          <TextField label="Avisar que queda poco cuando llegue a" type="number" value={form.alertaPct} fullWidth
            slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
            helperText={+form.capacidadTotal > 0 && form.alertaPct !== ''
              ? `Avisará cuando queden ${numero(+form.capacidadTotal * +form.alertaPct / 100, 1)} galones o menos` : ' '}
            onChange={e => setForm(f => ({ ...f, alertaPct: e.target.value }))}/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.nombre.trim() || !form.productoId || !(+form.capacidadTotal > 0)}>
            {saving ? <CircularProgress size={18}/> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={!!eliminar} title="Eliminar tanque" confirmLabel="Eliminar" loading={eliminando}
        message={`¿Deseas eliminar el tanque "${eliminar?.nombre}"? Esta acción no se puede deshacer.`}
        onConfirm={handleEliminar} onCancel={() => setEliminar(null)}/>
    </>
  )
}
