$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── EquiposPage ───────────────────────────────────────────────────────────────
W 'pages\Maquinaria\EquiposPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, IconButton, Tooltip, Pagination, CircularProgress,
  Alert, Typography, TextField, InputAdornment, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, Grid
} from '@mui/material'
import { Search, Add, Edit, Build } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { maquinariaApi } from '../../api/maquinaria'
import type { Equipo } from '../../types'

const EMPTY: Partial<Equipo> = {
  codigo: '', nombre: '', clase: '', tipo: '', medida: 'h',
  lecturaActual: 0, intervaloMantenimiento: 0, consumoReferencia: 0, activo: true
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

  const handleOpen = (e?: Equipo) => {
    if (e) { setForm({ ...e }); setEditId(e.id) }
    else { setForm(EMPTY); setEditId(null) }
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editId) await maquinariaApi.actualizarEquipo(editId, form as Equipo)
      else await maquinariaApi.crearEquipo(form as Equipo)
      setOpen(false); load()
    } catch { setError('Error al guardar') }
    finally { setSaving(false) }
  }

  const getEstadoChip = (e: Equipo) => {
    if (e.estadoMantenimiento === 'VENCIDO') return <Chip label="Vencido" size="small" color="error"/>
    if (e.estadoMantenimiento === 'PROXIMO') return <Chip label="Próximo" size="small" color="warning"/>
    return <Chip label="OK" size="small" color="success" variant="outlined"/>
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
              <TableCell>Código</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Clase / Tipo</TableCell>
              <TableCell align="right">Lectura actual</TableCell>
              <TableCell align="right">Prox. mant.</TableCell>
              <TableCell>Mantenimiento</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell><Typography variant="caption" fontFamily="monospace">{r.codigo}</Typography></TableCell>
                <TableCell fontWeight={500}>{r.nombre}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.clase} / {r.tipo}</TableCell>
                <TableCell align="right">{r.lecturaActual.toFixed(1)} {r.medida}</TableCell>
                <TableCell align="right">{r.proximoMantenimiento?.toFixed(1) ?? '—'} {r.medida}</TableCell>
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
          <Grid container spacing={2}>
            <Grid item xs={6}><TextField label="Código" value={form.codigo ?? ''} onChange={e => setForm(f => ({ ...f, codigo: e.target.value }))} fullWidth/></Grid>
            <Grid item xs={6}><TextField label="Nombre" value={form.nombre ?? ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} fullWidth/></Grid>
            <Grid item xs={6}><TextField label="Clase" value={form.clase ?? ''} onChange={e => setForm(f => ({ ...f, clase: e.target.value }))} fullWidth/></Grid>
            <Grid item xs={6}><TextField label="Tipo" value={form.tipo ?? ''} onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))} fullWidth/></Grid>
            <Grid item xs={4}><TextField label="Medida (h/km)" value={form.medida ?? ''} onChange={e => setForm(f => ({ ...f, medida: e.target.value }))} fullWidth/></Grid>
            <Grid item xs={4}><TextField label="Lectura actual" type="number" value={form.lecturaActual ?? 0} onChange={e => setForm(f => ({ ...f, lecturaActual: +e.target.value }))} fullWidth/></Grid>
            <Grid item xs={4}><TextField label="Intervalo mant." type="number" value={form.intervaloMantenimiento ?? 0} onChange={e => setForm(f => ({ ...f, intervaloMantenimiento: +e.target.value }))} fullWidth/></Grid>
            <Grid item xs={6}><TextField label="Consumo ref. (gal/h)" type="number" value={form.consumoReferencia ?? 0} onChange={e => setForm(f => ({ ...f, consumoReferencia: +e.target.value }))} fullWidth/></Grid>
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
'@

# ─── MantenimientosPage ────────────────────────────────────────────────────────
W 'pages\Maquinaria\MantenimientosPage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Button, Pagination, CircularProgress, Alert, Typography,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Grid, Autocomplete, Divider
} from '@mui/material'
import { Add } from '@mui/icons-material'
import PageHeader from '../../components/PageHeader'
import { maquinariaApi } from '../../api/maquinaria'
import { catalogoApi } from '../../api/catalogo'
import type { Mantenimiento, Equipo, Producto } from '../../types'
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
  const [productos, setProductos] = useState<Producto[]>([])
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    equipoId: 0, lectura: '', descripcion: '', observacion: '',
    repuestos: [{ productoId: 0, cantidad: '' }]
  })
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await maquinariaApi.listarMantenimientos(page, PAGE_SIZE)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar mantenimientos') }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    maquinariaApi.listarEquipos(1, 200).then(r => setEquipos(r.data.items))
    catalogoApi.listarProductos(1, 200).then(r => setProductos(r.data.items))
  }, [])

  const addRep = () => setForm(f => ({ ...f, repuestos: [...f.repuestos, { productoId: 0, cantidad: '' }] }))
  const updRep = (i: number, k: string, v: unknown) => setForm(f => ({
    ...f, repuestos: f.repuestos.map((r, j) => j === i ? { ...r, [k]: v } : r)
  }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await maquinariaApi.registrarMantenimiento({
        equipoId: form.equipoId, lectura: +form.lectura,
        descripcion: form.descripcion, observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0,
        repuestos: form.repuestos.filter(r => r.productoId && r.cantidad).map(r => ({
          productoId: r.productoId, cantidad: +r.cantidad
        }))
      })
      setOpen(false)
      setForm({ equipoId: 0, lectura: '', descripcion: '', observacion: '', repuestos: [{ productoId: 0, cantidad: '' }] })
      load()
    } catch { setError('Error al registrar mantenimiento') }
    finally { setSaving(false) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Mantenimientos" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => setOpen(true)}>Registrar</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Fecha</TableCell>
              <TableCell>Equipo</TableCell>
              <TableCell align="right">Lectura</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell align="right">Repuestos</TableCell>
              <TableCell align="right">Costo total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{new Date(r.fecha).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.equipoNombre}</TableCell>
                <TableCell align="right">{r.lectura.toFixed(1)} {r.medida}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.descripcion}</TableCell>
                <TableCell align="right">{r.totalRepuestos}</TableCell>
                <TableCell align="right">{r.costoTotal ? `S/ ${r.costoTotal.toFixed(2)}` : '—'}</TableCell>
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
          <Grid container spacing={2}>
            <Grid item xs={8}>
              <Autocomplete options={equipos} getOptionLabel={o => `${o.codigo} - ${o.nombre}`}
                onChange={(_, v) => setForm(f => ({ ...f, equipoId: v?.id ?? 0 }))}
                renderInput={p => <TextField {...p} label="Equipo" fullWidth/>}/>
            </Grid>
            <Grid item xs={4}>
              <TextField label={`Lectura actual`} type="number" value={form.lectura}
                onChange={e => setForm(f => ({ ...f, lectura: e.target.value }))} fullWidth/>
            </Grid>
            <Grid item xs={12}>
              <TextField label="Descripción del mantenimiento" value={form.descripcion}
                onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} fullWidth/>
            </Grid>
            <Grid item xs={12}>
              <TextField label="Observación" value={form.observacion}
                onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
            </Grid>
          </Grid>
          <Divider/>
          <Typography variant="subtitle2">Repuestos utilizados</Typography>
          {form.repuestos.map((r, i) => (
            <Grid container spacing={1} key={i}>
              <Grid item xs={8}>
                <Autocomplete options={productos} getOptionLabel={o => `${o.codigo} - ${o.nombre}`}
                  onChange={(_, v) => updRep(i, 'productoId', v?.id ?? 0)}
                  renderInput={p => <TextField {...p} label="Producto" size="small" fullWidth/>}/>
              </Grid>
              <Grid item xs={4}>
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
    </>
  )
}
'@

Write-Host "Maquinaria pages done"
