$F = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$F\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── CombustiblePage ───────────────────────────────────────────────────────────
W 'pages\Combustible\CombustiblePage.tsx' @'
import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Grid, Card, CardContent, Typography, Button, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Pagination, CircularProgress,
  Alert, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Autocomplete, LinearProgress
} from '@mui/material'
import { Add, LocalGasStation } from '@mui/icons-material'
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
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    equipoId: 0, tanqueId: 0, galones: '', horasTrabajadas: '', observacion: ''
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
    maquinariaApi.listarEquipos(1, 200).then(r => setEquipos(r.data.items))
  }, [])

  useEffect(() => { loadAbastecimientos() }, [loadAbastecimientos])

  const handleSave = async () => {
    setSaving(true)
    try {
      await combustibleApi.registrarAbastecimiento({
        equipoId: form.equipoId,
        tanqueId: form.tanqueId,
        galones: +form.galones,
        horasTrabajadas: form.horasTrabajadas ? +form.horasTrabajadas : undefined,
        observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0
      })
      setOpen(false)
      setForm({ equipoId: 0, tanqueId: 0, galones: '', horasTrabajadas: '', observacion: '' })
      loadTanques(); loadAbastecimientos()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? 'Error al registrar abastecimiento')
    } finally { setSaving(false) }
  }

  const totalGal = tanques.reduce((s, t) => s + t.stockActual, 0)
  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Control de combustible"
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => setOpen(true)}>Registrar abastecimiento</Button>}/>

      {/* KPIs */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Total tanques" value={tanques.length} icon={<LocalGasStation/>} color="#1976d2"/>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KpiCard title="Stock total (gal)" value={+totalGal.toFixed(1)} icon={<LocalGasStation/>} color="#2e7d32"/>
        </Grid>
      </Grid>

      {/* Estado tanques */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {tanques.map(t => (
          <Grid item xs={12} sm={6} md={4} key={t.tanqueId}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600}>{t.nombre}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {t.stockActual.toFixed(1)} / {t.capacidadTotal.toFixed(1)} gal
                </Typography>
                <LinearProgress
                  variant="determinate" value={Math.min(t.porcentajeOcupado, 100)}
                  sx={{
                    height: 10, borderRadius: 5,
                    '& .MuiLinearProgress-bar': {
                      bgcolor: t.porcentajeOcupado < 20 ? '#d32f2f' : t.porcentajeOcupado < 50 ? '#ed6c02' : '#2e7d32'
                    }
                  }}/>
                <Typography variant="caption" color="text.secondary">{t.porcentajeOcupado}% ocupado</Typography>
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
      <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>Historial de abastecimientos</Typography>
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Fecha</TableCell>
              <TableCell>Equipo</TableCell>
              <TableCell>Tanque</TableCell>
              <TableCell align="right">Galones</TableCell>
              <TableCell align="right">Horas trab.</TableCell>
              <TableCell>Observación</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{new Date(r.fecha).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.equipoNombre}</TableCell>
                <TableCell>{r.tanqueNombre}</TableCell>
                <TableCell align="right" sx={{ color: '#1976d2', fontWeight: 600 }}>{r.galones.toFixed(2)}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>{r.horasTrabajadas?.toFixed(1) ?? '—'}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.observacion ?? '—'}</TableCell>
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
        <DialogTitle>Registrar abastecimiento</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <Autocomplete options={equipos} getOptionLabel={o => `${o.codigo} - ${o.nombre}`}
            onChange={(_, v) => setForm(f => ({ ...f, equipoId: v?.id ?? 0 }))}
            renderInput={p => <TextField {...p} label="Equipo" fullWidth/>}/>
          <Autocomplete options={tanques} getOptionLabel={o => `${o.nombre} (${o.stockActual.toFixed(1)} gal)`}
            onChange={(_, v) => setForm(f => ({ ...f, tanqueId: v?.tanqueId ?? 0 }))}
            renderInput={p => <TextField {...p} label="Tanque" fullWidth/>}/>
          <TextField label="Galones despachados" type="number" value={form.galones}
            onChange={e => setForm(f => ({ ...f, galones: e.target.value }))} fullWidth/>
          <TextField label="Horas trabajadas (opcional)" type="number" value={form.horasTrabajadas}
            onChange={e => setForm(f => ({ ...f, horasTrabajadas: e.target.value }))} fullWidth/>
          <TextField label="Observación" value={form.observacion}
            onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth/>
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
'@

Write-Host "Combustible page done"
