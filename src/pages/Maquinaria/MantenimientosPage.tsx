import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, Pagination, CircularProgress, Alert, Typography,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Grid, Autocomplete, Divider, MenuItem, IconButton, Tooltip
} from '@mui/material'
import { Add, Visibility } from '@mui/icons-material'
import DetalleDialog from '../../components/DetalleDialog'
import { etiqueta, medidaTexto, mensajeError, numero } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import ProductoAutocomplete from '../../components/ProductoAutocomplete'
import { maquinariaApi } from '../../api/maquinaria'
import type { Mantenimiento, Equipo } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function MantenimientosPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<Mantenimiento[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [verId, setVerId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    equipoId: 0, tipo: 'PREVENTIVO', lectura: '', descripcion: '',
    repuestos: [{ productoId: 0, cantidad: '' }]
  })
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await maquinariaApi.listarMantenimientos(page, PAGE_SIZE)
      // Los mas recientes primero
      setRows([...data.items].sort((a, b) => b.fechaRealizacion.localeCompare(a.fechaRealizacion) || b.id - a.id)); setTotal(data.total)
    } catch { setError('Error al cargar mantenimientos') }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    maquinariaApi.listarEquipos(1, 200).then(r => setEquipos(r.data.items ?? [])).catch(() => {})
  }, [])

  const addRep = () => setForm(f => ({ ...f, repuestos: [...f.repuestos, { productoId: 0, cantidad: '' }] }))
  const updRep = (i: number, k: string, v: unknown) => setForm(f => ({
    ...f, repuestos: f.repuestos.map((r, j) => j === i ? { ...r, [k]: v } : r)
  }))

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      await maquinariaApi.registrarMantenimiento({
        equipoId: form.equipoId, tipo: form.tipo, lecturaNueva: +form.lectura,
        descripcion: form.descripcion,
        usuarioId: user?.id ?? 0,
        repuestos: form.repuestos.filter(r => r.productoId && r.cantidad).map(r => ({
          productoId: r.productoId, cantidad: +r.cantidad
        }))
      })
      setOpen(false)
      setForm({ equipoId: 0, tipo: 'PREVENTIVO', lectura: '', descripcion: '', repuestos: [{ productoId: 0, cantidad: '' }] })
      load()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'Error al registrar mantenimiento'))
    } finally { setSaving(false) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Mantenimientos" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => { setFormError(''); setOpen(true) }}>Registrar mantenimiento</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Fecha</TableCell>
              <TableCell>Equipo</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell align="right">Lectura</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell>Repuestos usados</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={7}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{new Date(r.fechaRealizacion).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.equipoNombre ?? '—'}</TableCell>
                <TableCell>{etiqueta(r.tipo)}</TableCell>
                <TableCell align="right">{numero(r.lecturaAlMantener)} {medidaTexto(r.medida)}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.descripcion || '—'}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.repuestos || 'Ninguno'}</TableCell>
                <TableCell align="center">
                  <Tooltip title="Ver detalle">
                    <IconButton size="small" onClick={() => setVerId(r.id)}><Visibility fontSize="small"/></IconButton>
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

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Registrar mantenimiento</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <Grid container spacing={2}>
            <Grid size={8}>
              <Autocomplete options={equipos} getOptionLabel={o => o.nombre} getOptionKey={o => o.id}
                onChange={(_, v) => setForm(f => ({ ...f, equipoId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Equipo" fullWidth/>}/>
            </Grid>
            <Grid size={4}>
              <TextField label={`Lectura actual (${medidaTexto(equipos.find(e => e.id === form.equipoId)?.medidaControl) || 'horas o km'})`} type="number" value={form.lectura}
                onChange={e => setForm(f => ({ ...f, lectura: e.target.value }))} fullWidth/>
            </Grid>
            <Grid size={4}>
              <TextField select label="Tipo" value={form.tipo}
                onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))} fullWidth>
                <MenuItem value="PREVENTIVO">Preventivo</MenuItem>
                <MenuItem value="CORRECTIVO">Correctivo</MenuItem>
              </TextField>
            </Grid>
            <Grid size={8}>
              <TextField label="¿Qué se le hizo?" value={form.descripcion}
                onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} fullWidth/>
            </Grid>
          </Grid>
          <Divider/>
          <Typography variant="subtitle2">Repuestos usados (opcional, se descuentan del stock)</Typography>
          {form.repuestos.map((r, i) => (
            <Grid container spacing={1} key={i}>
              <Grid size={8}>
                <ProductoAutocomplete size="small" value={r.productoId}
                  onChange={(id) => updRep(i, 'productoId', id)}/>
              </Grid>
              <Grid size={4}>
                <TextField label="Cantidad" type="number" size="small" value={r.cantidad}
                  onChange={e => updRep(i, 'cantidad', e.target.value)} fullWidth/>
              </Grid>
            </Grid>
          ))}
          <Button size="small" onClick={addRep} sx={{ alignSelf: 'flex-start' }}>+ Agregar repuesto</Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.equipoId || !form.lectura || !form.descripcion}>
            {saving ? <CircularProgress size={18}/> : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>

      <DetalleDialog url={verId ? `/mantenimientos/${verId}` : null} titulo="Detalle del mantenimiento" onClose={() => setVerId(null)}
        textoSinProductos="No se usaron repuestos"/>
    </>
  )
}

