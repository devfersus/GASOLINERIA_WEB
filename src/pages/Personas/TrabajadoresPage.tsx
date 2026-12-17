import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, TextField, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, MenuItem, Switch, FormControlLabel
} from '@mui/material'
import { Search, Add, Edit } from '@mui/icons-material'
import { mensajeError } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import { personasApi } from '../../api/personas'
import type { Trabajador, Carpeta } from '../../types'

const EMPTY: Partial<Trabajador> = { nombre: '', cargo: '', dni: '', activo: true }

export default function TrabajadoresPage() {
  const [rows, setRows] = useState<Trabajador[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<typeof EMPTY>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [carpetas, setCarpetas] = useState<Carpeta[]>([])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await personasApi.listarTrabajadores(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar trabajadores') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    personasApi.listarCarpetas(1, 200).then(r => setCarpetas(r.data.items ?? [])).catch(() => {})
  }, [])

  const handleOpen = async (row?: Trabajador) => {
    if (row) {
      // Se pide la ficha completa para no perder datos al guardar
      let t: Trabajador
      try { t = (await personasApi.obtenerTrabajador(row.id)).data }
      catch (err: unknown) { setError(mensajeError(err, 'No se pudo abrir el trabajador')); return }
      setError('')
      setForm({ ...t }); setEditId(t.id)
    }
    else { setForm(EMPTY); setEditId(null) }
    setFormError('')
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      if (editId) await personasApi.actualizarTrabajador(editId, form as Trabajador)
      else await personasApi.crearTrabajador(form as Trabajador)
      setOpen(false); load()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'Error al guardar'))
    } finally { setSaving(false) }
  }

  return (
    <>
      <PageHeader title="Trabajadores" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo trabajador</Button>}/>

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
              <TableCell>Cargo</TableCell>
              <TableCell>DNI</TableCell>
              <TableCell>Teléfono</TableCell>
              <TableCell>Carpeta</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={7}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{r.nombre}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.cargo || '—'}</TableCell>
                <TableCell><Typography variant="caption" fontFamily="monospace">{r.dni || '—'}</Typography></TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.telefono || '—'}</TableCell>
                <TableCell>{carpetas.find(c => c.id === r.carpetaId)?.nombre ?? '—'}</TableCell>
                <TableCell>
                  <Chip label={r.activo ? 'Activo' : 'Inactivo'} size="small"
                    color={r.activo ? 'success' : 'default'} variant="filled"/>
                </TableCell>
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

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editId ? 'Editar trabajador' : 'Nuevo trabajador'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <TextField label="Nombre completo" value={form.nombre ?? ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth autoFocus/>
          <TextField label="Cargo" value={form.cargo ?? ''} onChange={e => setForm(f => ({ ...f, cargo: e.target.value }))} fullWidth/>
          <TextField label="DNI" value={form.dni ?? ''} onChange={e => setForm(f => ({ ...f, dni: e.target.value }))} fullWidth/>
          <TextField label="Teléfono" value={form.telefono ?? ''} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} fullWidth/>
          <TextField select label="Carpeta" value={carpetas.some(c => c.id === form.carpetaId) ? form.carpetaId : ''}
            onChange={e => setForm(f => ({ ...f, carpetaId: e.target.value ? +e.target.value : null }))} fullWidth>
            <MenuItem value="">Ninguna</MenuItem>
            {carpetas.map(c => <MenuItem key={c.id} value={c.id}>{c.nombre}</MenuItem>)}
          </TextField>
          {editId && (
            <FormControlLabel label="Trabajador activo (si lo apagas, ya no aparecerá en la lista)"
              control={<Switch checked={form.activo ?? true} onChange={e => setForm(f => ({ ...f, activo: e.target.checked }))}/>}/>
          )}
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
