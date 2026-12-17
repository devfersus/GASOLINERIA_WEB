import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, TextField, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, FormControl, InputLabel, Select, MenuItem,
  Switch, FormControlLabel
} from '@mui/material'
import { Search, Add, Edit } from '@mui/icons-material'
import { mensajeError } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import { seguridadApi } from '../../api/seguridad'
import type { Usuario, Perfil } from '../../types'

const EMPTY = { alias: '', perfilId: 0, activo: true, password: '' }

export default function UsuariosPage() {
  const [rows, setRows] = useState<Usuario[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [perfiles, setPerfiles] = useState<Perfil[]>([])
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
      const { data } = await seguridadApi.listarUsuarios(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar usuarios') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    seguridadApi.listarPerfiles(1, 100).then(r => setPerfiles(r.data.items ?? [])).catch(() => {})
  }, [])

  const handleOpen = async (row?: Usuario) => {
    if (row) {
      // Se pide la ficha completa para no perder datos al guardar
      let u: Usuario
      try { u = (await seguridadApi.obtenerUsuario(row.id)).data }
      catch (err: unknown) { setError(mensajeError(err, 'No se pudo abrir el usuario')); return }
      setError('')
      setForm({ alias: u.alias, perfilId: u.perfilId, activo: u.activo, password: '' }); setEditId(u.id)
    }
    else { setForm(EMPTY); setEditId(null) }
    setFormError('')
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      if (editId) await seguridadApi.actualizarUsuario(editId, form)
      else await seguridadApi.crearUsuario(form)
      setOpen(false); load()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'Error al guardar usuario'))
    } finally { setSaving(false) }
  }

  return (
    <>
      <PageHeader title="Usuarios del sistema" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => handleOpen()}>Nuevo usuario</Button>}/>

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
              <TableCell>Usuario</TableCell>
              <TableCell>Perfil</TableCell>
              <TableCell>Qué puede hacer</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={5}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography fontWeight={600}>{r.alias}</Typography></TableCell>
                <TableCell>{r.perfilNombre ?? '—'}</TableCell>
                <TableCell>
                  <Chip label={r.rolFuncional ?? '—'} size="small"
                    color={r.rolFuncional === 'Aprobador' ? 'primary' : 'default'} variant="outlined"/>
                </TableCell>
                <TableCell>
                  <Chip label={r.activo ? 'Activo' : 'Inactivo'} size="small"
                    color={r.activo ? 'success' : 'default'}/>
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
        <DialogTitle>{editId ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <TextField label="Nombre de usuario (para ingresar)" value={form.alias}
            onChange={e => setForm(f => ({ ...f, alias: e.target.value }))} fullWidth autoFocus
            disabled={!!editId}/>
          {!editId && (
            <TextField label="Contraseña inicial" type="password" value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))} fullWidth/>
          )}
          <FormControl fullWidth>
            <InputLabel>Perfil</InputLabel>
            <Select value={form.perfilId || ''} label="Perfil"
              onChange={e => setForm(f => ({ ...f, perfilId: e.target.value as number }))}>
              {perfiles.map(p => <MenuItem key={p.id} value={p.id}>{p.nombre}</MenuItem>)}
            </Select>
          </FormControl>
          {!!form.perfilId && (
            <Typography variant="body2" color="text.secondary">
              Con este perfil será <b>{perfiles.find(p => p.id === form.perfilId)?.esAprobador ? 'Aprobador' : 'Almacenero'}</b>.
            </Typography>
          )}
          {editId && (
            <FormControlLabel label={form.activo ? 'Puede ingresar al sistema' : 'No puede ingresar al sistema'}
              control={<Switch checked={form.activo} onChange={e => setForm(f => ({ ...f, activo: e.target.checked }))}/>}/>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.alias || !form.perfilId || (!editId && !form.password)}>
            {saving ? <CircularProgress size={18}/> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
