import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, InputAdornment, Pagination, Chip, Alert,
  CircularProgress, Typography, LinearProgress, Tooltip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material'
import { Search, Warning, TuneRounded } from '@mui/icons-material'
import { mensajeError, numero } from '../../utils/textos'
import PageHeader from '../../components/PageHeader'
import ProductoAutocomplete from '../../components/ProductoAutocomplete'
import { inventarioApi } from '../../api/inventario'
import type { StockItem } from '../../types'
import { useAuth } from '../../context/AuthContext'

export default function StockPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<StockItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Ajustar stock
  const [ajusteOpen, setAjusteOpen] = useState(false)
  const [ajusteSaving, setAjusteSaving] = useState(false)
  const [ajusteError, setAjusteError] = useState('')
  const [ajusteForm, setAjusteForm] = useState({ productoId: 0, nuevaCantidad: '', observacion: '' })
  const PAGE_SIZE = 20

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await inventarioApi.listarStock(page, PAGE_SIZE, search || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar stock') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])

  const openAjuste = () => {
    setAjusteForm({ productoId: 0, nuevaCantidad: '', observacion: '' })
    setAjusteError('')
    setAjusteOpen(true)
  }

  const handleAjusteSave = async () => {
    setAjusteSaving(true); setAjusteError('')
    try {
      await inventarioApi.ajustarStock({
        productoId: ajusteForm.productoId,
        nuevaCantidad: +ajusteForm.nuevaCantidad,
        observacion: ajusteForm.observacion || undefined,
        usuarioId: user?.id ?? 0
      })
      setAjusteOpen(false); load()
    } catch (e: unknown) {
      setAjusteError(mensajeError(e, 'Error al ajustar stock'))
    } finally { setAjusteSaving(false) }
  }

  const pages = Math.ceil(total / PAGE_SIZE)

  const getStockColor = (item: StockItem) => {
    if (!item.controlStock) return 'text.secondary'
    if (item.stock <= 0) return '#d32f2f'
    if (item.stock <= item.stockMinimo) return '#ed6c02'
    return '#2e7d32'
  }

  const getChip = (item: StockItem) => {
    if (!item.controlStock) return <Chip label="Sin control" size="small" variant="outlined"/>
    if (item.stock <= 0) return <Chip label="Agotado" size="small" color="error"/>
    if (item.stock <= item.stockMinimo) return <Chip label="Por agotarse" size="small" color="warning"/>
    return <Chip label="Normal" size="small" color="success" variant="outlined"/>
  }

  return (
    <>
      <PageHeader title="Stock de productos" subtitle={`${total} productos`}
        action={<Button variant="contained" startIcon={<TuneRounded/>} onClick={openAjuste}>Corregir stock</Button>}/>

      <Paper sx={{ mb: 2, p: 2 }}>
        <TextField size="small" placeholder="Buscar producto…" value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small"/></InputAdornment> }}
          sx={{ minWidth: 300 }}/>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <LinearProgress sx={{ mb: 1 }}/>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Código</TableCell>
              <TableCell>Producto</TableCell>
              <TableCell>Categoría</TableCell>
              <TableCell align="right">Stock actual</TableCell>
              <TableCell align="right">Stock mínimo</TableCell>
              <TableCell>Unidad</TableCell>
              <TableCell>Estado</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && !loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>No se encontraron productos</TableCell></TableRow>
            ) : rows.map(r => (
              <TableRow key={r.productoId} hover>
                <TableCell><Typography variant="caption" fontFamily="monospace">{r.codigo}</Typography></TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {r.controlStock && r.stock <= r.stockMinimo && (
                      <Tooltip title="Stock bajo o agotado">
                        <Warning fontSize="small" sx={{ color: r.stock <= 0 ? '#d32f2f' : '#ed6c02' }}/>
                      </Tooltip>
                    )}
                    {r.nombre}
                  </Box>
                </TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>{r.categoriaNombre ?? '—'}</TableCell>
                <TableCell align="right">
                  <Typography fontWeight={600} sx={{ color: getStockColor(r) }}>
                    {numero(r.stock)}
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>{numero(r.stockMinimo)}</TableCell>
                <TableCell>{r.unidadMedida}</TableCell>
                <TableCell>{getChip(r)}</TableCell>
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

      {/* Ajustar stock dialog */}
      <Dialog open={ajusteOpen} onClose={() => setAjusteOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Corregir stock</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          {ajusteError && <Alert severity="error" onClose={() => setAjusteError('')}>{ajusteError}</Alert>}
          <ProductoAutocomplete value={ajusteForm.productoId}
            onChange={(id) => setAjusteForm(f => ({ ...f, productoId: id }))}/>
          <TextField label="Cantidad real que hay ahora" type="number" value={ajusteForm.nuevaCantidad}
            onChange={e => setAjusteForm(f => ({ ...f, nuevaCantidad: e.target.value }))} fullWidth/>
          <TextField label="Motivo de la corrección" value={ajusteForm.observacion}
            onChange={e => setAjusteForm(f => ({ ...f, observacion: e.target.value }))} fullWidth multiline rows={2}/>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAjusteOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleAjusteSave}
            disabled={ajusteSaving || !ajusteForm.productoId || !ajusteForm.nuevaCantidad}>
            {ajusteSaving ? <CircularProgress size={18}/> : 'Guardar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
