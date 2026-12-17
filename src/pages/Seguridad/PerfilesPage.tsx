import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, TextField, Dialog, DialogTitle, DialogContent,
  DialogActions, Chip
} from '@mui/material'
import { Add, Edit } from '@mui/icons-material'
import { mensajeError } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import { seguridadApi } from '../../api/seguridad'
import type { Perfil } from '../../types'

const EMPTY: Partial<Perfil> = { nombre: '' }

export default function PerfilesPage() {
  const [rows, setRows] = useState<Perfil[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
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
      const { data } = await seguridadApi.listarPerfiles(page, PAGE_SIZE)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar perfiles') }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { load() }, [load])

  const handleOpen = async (row?: Perfil) => {
    if (row) {
      // Se pide la ficha completa para no perder datos al guardar
      let p: Perfil
      try { p = (await seguridadApi.obtenerPerfil(row.id)).data }
      catch (err: unknown) { setError(mensajeError(err, 'No se pudo abrir el perfil')); return }
      setError('')
      setForm({ ...p }); setEditId(p.id)
    }
    else { setForm(EMPTY); setEditId(null) }
    setFormError('')
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      if (editId) await seguridadApi.actualizarPerfil(editId, form as Perfil)
      else await seguridadApi.crearPerfil(form as Perfil)
      setOpen(false); load()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'Error al guardar'))
    } finally { setSaving(false) }
  }

  return (
    <>
      <PageHeader title="Perfiles de acceso" subtitle={`${total} perfiles`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo perfil</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Nombre</TableCell>
              <TableCell>Qué puede hacer</TableCell>
              <TableCell align="right">Usuarios</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={4}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell sx={{ fontWeight: 600 }}>{r.nombre}</TableCell>
                <TableCell>
                  <Chip label={r.esAprobador ? 'Aprobador' : 'Almacenero'} size="small"
                    color={r.esAprobador ? 'primary' : 'default'} variant="outlined"/>
                </TableCell>
                <TableCell align="right">
                  <Chip label={r.totalUsuarios ?? 0} size="small" color="primary" variant="outlined"/>
                </TableCell>
                <TableCell align="center">
                  <Tooltip title="Editar">
                    <IconButton size="small" onClick={() => handleOpen(r)}><Edit fontSize="small"/></IconButton>
                  </Tooltip>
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
        <DialogTitle>{editId ? 'Editar perfil' : 'Nuevo perfil'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <TextField label="Nombre" value={form.nombre ?? ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth autoFocus/>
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

