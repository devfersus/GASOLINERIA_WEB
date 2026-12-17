import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Grid, Card, CardContent, Typography, Button, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Pagination, CircularProgress,
  Alert, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Autocomplete, LinearProgress
} from '@mui/material'
import { Add, LocalGasStation } from '@mui/icons-material'
import { mensajeError, numero } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import KpiCard from '../../components/KpiCard'
import { combustibleApi } from '../../api/combustible'
import { maquinariaApi } from '../../api/maquinaria'
import type { EstadoTanque, Abastecimiento, Equipo } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function CombustiblePage() {
  const { user } = useAuth()
  const [tanques, setTanques] = useState<EstadoTanque[]>([])
  const [rows, setRows] = useState<Abastecimiento[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    equipoId: 0, tanqueId: 0, galones: '', horasTrabajadas: ''
  })
  const PAGE_SIZE = 20

  const loadTanques = async () => {
    try {
      const { data } = await combustibleApi.estadoTanques()
      setTanques(data)
    } catch {}
  }

  const loadAbastecimientos = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await combustibleApi.listarAbastecimientos(page, PAGE_SIZE)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar abastecimientos') }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => {
    loadTanques()
    maquinariaApi.listarEquipos(1, 200).then(r => setEquipos(r.data.items ?? [])).catch(() => {})
  }, [])

  useEffect(() => { loadAbastecimientos() }, [loadAbastecimientos])

  const handleSave = async () => {
    setSaving(true); setFormError('')
    try {
      await combustibleApi.registrarAbastecimiento({
        equipoId: form.equipoId,
        tanqueId: form.tanqueId,
        galones: +form.galones,
        horasTrabajadas: form.horasTrabajadas ? +form.horasTrabajadas : undefined,
        usuarioId: user?.id ?? 0
      })
      setOpen(false)
      setForm({ equipoId: 0, tanqueId: 0, galones: '', horasTrabajadas: '' })
      loadTanques(); loadAbastecimientos()
    } catch (e: unknown) {
      setFormError(mensajeError(e, 'No se pudo registrar la entrega de combustible'))
    } finally { setSaving(false) }
  }

  const totalGal = tanques.reduce((s, t) => s + t.stockActual, 0)
  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Control de combustible"
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => { setFormError(''); setOpen(true) }}>Registrar entrega de combustible</Button>}/>

      {/* KPIs */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="Tanques" value={tanques.length} icon={<LocalGasStation/>} color="#1976d2"/>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="Combustible disponible (galones)" value={numero(totalGal, 1)} icon={<LocalGasStation/>} color="#2e7d32"/>
        </Grid>
      </Grid>

      {/* Estado tanques */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {tanques.map(t => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={t.tanqueId}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600}>{t.nombre}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {numero(t.stockActual, 1)} de {numero(t.capacidadTotal, 1)} galones
                </Typography>
                <LinearProgress
                  variant="determinate" value={Math.min(t.porcentajeOcupado, 100)}
                  sx={{
                    height: 10, borderRadius: 5,
                    '& .MuiLinearProgress-bar': {
                      bgcolor: t.nivelBajo ? '#d32f2f' : '#2e7d32'
                    }
                  }}/>
                <Typography variant="caption" color="text.secondary">{t.porcentajeOcupado}% lleno</Typography>
                {t.nivelBajo && <Alert severity="error" sx={{ mt: 1, py: 0 }}>Queda poco combustible</Alert>}
                {t.stockActual > t.capacidadTotal && (
                  <Alert severity="warning" sx={{ mt: 1, py: 0 }}>Hay más galones registrados que la capacidad del tanque. Revisa el stock o la capacidad.</Alert>
                )}
                {t.autonomiaDias !== undefined && (
                  <Typography variant="caption" display="block" color="text.secondary">
                    Autonomía estimada: {t.autonomiaDias.toFixed(1)} días
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Historial abastecimientos */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>Últimas entregas de combustible</Typography>
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Fecha</TableCell>
              <TableCell>Equipo</TableCell>
              <TableCell>Tanque</TableCell>
              <TableCell align="right">Galones</TableCell>
              <TableCell align="right">Horas trabajadas</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={5}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{new Date(r.fechaAbastecimiento).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.equipoNombre ?? '—'}</TableCell>
                <TableCell>{r.tanqueNombre ?? '—'}</TableCell>
                <TableCell align="right" sx={{ color: '#1976d2', fontWeight: 600 }}>{r.galones.toFixed(2)}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>{r.horasTrabajadas ? numero(r.horasTrabajadas) : '—'}</TableCell>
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

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar entrega de combustible</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <Autocomplete options={equipos} getOptionLabel={o => o.nombre} getOptionKey={o => o.id}
            onChange={(_, v) => setForm(f => ({ ...f, equipoId: v?.id ?? 0 }))}
            renderInput={p => <TextField {...p} label="Equipo" fullWidth/>}/>
          <Autocomplete options={tanques} getOptionLabel={o => `${o.nombre} (hay ${numero(o.stockActual, 1)} galones)`}
            onChange={(_, v) => setForm(f => ({ ...f, tanqueId: v?.tanqueId ?? 0 }))}
            renderInput={p => <TextField {...p} label="Tanque" fullWidth/>}/>
          <TextField label="Galones entregados" type="number" value={form.galones}
            onChange={e => setForm(f => ({ ...f, galones: e.target.value }))} fullWidth/>
          <TextField label="Horas trabajadas (opcional)" type="number" value={form.horasTrabajadas}
            onChange={e => setForm(f => ({ ...f, horasTrabajadas: e.target.value }))} fullWidth/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.equipoId || !form.tanqueId || !form.galones}>
            {saving ? <CircularProgress size={18}/> : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}


