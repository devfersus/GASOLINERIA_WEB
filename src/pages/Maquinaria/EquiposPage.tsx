import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, TextField, MenuItem, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, Grid, Switch, FormControlLabel
} from '@mui/material'
import { Search, Add, Edit } from '@mui/icons-material'
import { medidaTexto, mensajeError, numero } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import { maquinariaApi } from '../../api/maquinaria'
import type { Equipo } from '../../types'

const EMPTY: Partial<Equipo> = {
  nombre: '', clase: '', tipo: '', medidaControl: 'h',
  lecturaActual: 0, intervaloMantenimiento: 250, consumoCombustibleRef: undefined, activo: true
}

export default function EquiposPage() {
  const [rows, setRows] = useState<Equipo[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<typeof EMPTY>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await maquinariaApi.listarEquipos(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar equipos') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])

  const handleOpen = async (row?: Equipo) => {
    if (row) {
      // Se pide la ficha completa para no perder datos al guardar
      let e: Equipo
      try { e = (await maquinariaApi.obtenerEquipo(row.id)).data }
      catch (err: unknown) { setError(mensajeError(err, 'No se pudo abrir el equipo')); return }
      setError('')
      setForm({ ...e, activo: e.activo ?? true, medidaControl: medidaTexto(e.medidaControl) === 'km' ? 'km' : 'h' }); setEditId(e.id)
    }
    else { setForm(EMPTY); setEditId(null) }
    setFormError('')
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      if (editId) await maquinariaApi.actualizarEquipo(editId, form as Equipo)
      else await maquinariaApi.crearEquipo(form as Equipo)
      setOpen(false); load()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'Error al guardar'))
    } finally { setSaving(false) }
  }

  const getEstadoChip = (e: Equipo) => {
    if (e.estadoMantenimiento === 'VENCIDO') return <Chip label="Ya le toca" size="small" color="error"/>
    if (e.estadoMantenimiento === 'PROXIMO') return <Chip label="Le toca pronto" size="small" color="warning"/>
    if (e.estadoMantenimiento === 'SIN_REGISTRO') return <Chip label="Sin mantenimientos aún" size="small" variant="outlined"/>
    if (e.estadoMantenimiento === 'SIN_PROGRAMA') return <Chip label="Sin programa" size="small" variant="outlined"/>
    return <Chip label="Al día" size="small" color="success" variant="outlined"/>
  }

  return (
    <>
      <PageHeader title="Equipos y maquinaria" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo equipo</Button>}/>

      <Paper sx={{ mb: 2, p: 2 }}>
        <TextField size="small" placeholder="Buscar…" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small"/></InputAdornment> }}
          sx={{ minWidth: 280 }}/>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Nombre</TableCell>
              <TableCell>Clase / Tipo</TableCell>
              <TableCell align="right">Lectura actual</TableCell>
              <TableCell align="right">Próximo mantenimiento</TableCell>
              <TableCell>Mantenimiento</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={6}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell sx={{ fontWeight: 500 }}>{r.nombre}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.clase} / {r.tipo}</TableCell>
                <TableCell align="right">{numero(r.lecturaActual)} {medidaTexto(r.medidaControl)}</TableCell>
                <TableCell align="right">{r.proximoMantenimiento != null ? `a los ${numero(r.proximoMantenimiento)} ${medidaTexto(r.medidaControl)}` : '—'}</TableCell>
                <TableCell>{getEstadoChip(r)}</TableCell>
                <TableCell align="center">
                  <Tooltip title="Editar"><IconButton size="small" onClick={() => handleOpen(r)}><Edit fontSize="small"/></IconButton></Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {Math.ceil(total / PAGE_SIZE) > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination count={Math.ceil(total / PAGE_SIZE)} page={page} onChange={(_, v) => setPage(v)} color="primary"/>
        </Box>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Editar equipo' : 'Nuevo equipo'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <Grid container spacing={2}>
            <Grid size={12}><TextField label="Nombre" value={form.nombre ?? ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth/></Grid>
            <Grid size={6}><TextField label="Clase (ej. EQUIPO, VEHICULO)" value={form.clase ?? ''} onChange={e => setForm(f => ({ ...f, clase: e.target.value }))} fullWidth/></Grid>
            <Grid size={6}><TextField label="Tipo (ej. SCOOP, CAMIONETA)" value={form.tipo ?? ''} onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))} fullWidth/></Grid>
            <Grid size={4}><TextField select label="Se mide en" value={form.medidaControl ?? 'h'} onChange={e => setForm(f => ({ ...f, medidaControl: e.target.value }))} fullWidth>
              <MenuItem value="h">Horas</MenuItem>
              <MenuItem value="km">Kilómetros</MenuItem>
            </TextField></Grid>
            <Grid size={4}><TextField label={`Lectura actual (${medidaTexto(form.medidaControl)})`} type="number" value={form.lecturaActual ?? 0} onChange={e => setForm(f => ({ ...f, lecturaActual: +e.target.value }))} fullWidth/></Grid>
            <Grid size={4}><TextField label={`Mantenimiento cada (${medidaTexto(form.medidaControl)})`} type="number" value={form.intervaloMantenimiento ?? 0} onChange={e => setForm(f => ({ ...f, intervaloMantenimiento: +e.target.value }))} fullWidth/></Grid>
            <Grid size={12}><TextField label="Consumo normal de combustible, galones por hora (opcional)" type="number" value={form.consumoCombustibleRef ?? ''} onChange={e => setForm(f => ({ ...f, consumoCombustibleRef: e.target.value === '' ? undefined : +e.target.value }))} fullWidth/></Grid>
            {editId && (
              <Grid size={12}><FormControlLabel label="Equipo en uso (si lo apagas, ya no aparecerá en la lista)"
                control={<Switch checked={form.activo ?? true} onChange={e => setForm(f => ({ ...f, activo: e.target.checked }))}/>}/></Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !form.nombre}>
            {saving ? <CircularProgress size={18}/> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}


