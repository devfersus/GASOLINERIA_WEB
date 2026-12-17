import { useState, useEffect } from 'react'
import {
  Box, Button, Paper, TextField, Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  CircularProgress, Alert, Pagination
} from '@mui/material'
import { Add } from '@mui/icons-material'
import { mensajeError, numero, soles } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import ProductoAutocomplete from '../../components/ProductoAutocomplete'
import { inventarioApi } from '../../api/inventario'
import type { MovimientoStock } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function EntradasPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<MovimientoStock[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    productoId: 0, cantidad: '', costoUnitario: '', numeroGuia: '', observacion: ''
  })
  const PAGE_SIZE = 20

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await inventarioApi.listarMovimientos(page, PAGE_SIZE, undefined, 'ENTRADA')
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar entradas') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [page])

  const handleSave = async () => {
    if (!form.productoId || !form.cantidad) return
    setSaving(true); setFormError('')
    try {
      await inventarioApi.registrarEntrada({
        productoId: form.productoId,
        cantidad: +form.cantidad,
        costoUnitario: form.costoUnitario ? +form.costoUnitario : undefined,
        numeroGuia: form.numeroGuia || undefined,
        observacion: form.observacion || undefined,
        usuarioId: user?.id ?? 0
      })
      setOpen(false)
      setForm({ productoId: 0, cantidad: '', costoUnitario: '', numeroGuia: '', observacion: '' })
      load()
    } catch (e: unknown) { setFormError(mensajeError(e, 'No se pudo registrar la entrada')) }
    finally { setSaving(false) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Entradas de stock" subtitle={`${total} registros`}
        action={<Button variant="contained" startIcon={<Add/>} onClick={() => { setFormError(''); setOpen(true) }}>Registrar entrada</Button>}/>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Fecha</TableCell>
              <TableCell>Producto</TableCell>
              <TableCell align="right">Cantidad</TableCell>
              <TableCell align="right">Costo unitario</TableCell>
              <TableCell>N° de guía</TableCell>
              <TableCell>Observación</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={6}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{new Date(r.fecha).toLocaleDateString('es-PE')}</TableCell>
                <TableCell>{r.productoNombre ?? '—'}</TableCell>
                <TableCell align="right" sx={{ color: '#2e7d32', fontWeight: 600 }}>+{numero(r.cantidad)}</TableCell>
                <TableCell align="right">{r.costoUnitario ? soles(r.costoUnitario) : '—'}</TableCell>
                <TableCell>{r.numeroGuia || '—'}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.observacion || '—'}</TableCell>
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
        <DialogTitle>Registrar entrada</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          {formError && <Alert severity="error" onClose={() => setFormError('')}>{formError}</Alert>}
          <ProductoAutocomplete value={form.productoId}
            onChange={(id) => setForm(f => ({ ...f, productoId: id }))}/>
          <TextField label="Cantidad" type="number" value={form.cantidad}
            onChange={e => setForm(f => ({ ...f, cantidad: e.target.value }))} fullWidth/>
          <TextField label="Costo unitario en soles (opcional)" type="number" value={form.costoUnitario}
            onChange={e => setForm(f => ({ ...f, costoUnitario: e.target.value }))} fullWidth/>
          <TextField label="N° de guía de remisión (opcional)" value={form.numeroGuia}
            onChange={e => setForm(f => ({ ...f, numeroGuia: e.target.value }))} fullWidth/>
          <TextField label="Observación (opcional)" value={form.observacion}
            onChange={e => setForm(f => ({ ...f, observacion: e.target.value }))} fullWidth multiline rows={2}/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}
            disabled={saving || !form.productoId || !form.cantidad}>
            {saving ? <CircularProgress size={18}/> : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

