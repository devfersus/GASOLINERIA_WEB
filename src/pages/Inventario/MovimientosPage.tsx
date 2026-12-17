import { useState, useEffect, useCallback } from 'react'
import {
  Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Pagination, Chip, Alert, CircularProgress, Typography,
  FormControl, InputLabel, Select, MenuItem
} from '@mui/material'
import { etiqueta, numero, observacionTexto } from '../../utils/textos'
import FilaVacia from '../../components/FilaVacia'
import PageHeader from '../../components/PageHeader'
import { inventarioApi } from '../../api/inventario'
import type { MovimientoStock } from '../../types'

const TIPOS = ['ENTRADA', 'AJUSTE_ENTRADA', 'SALIDA', 'SALIDA_ANULADA', 'MANTENIMIENTO', 'ABASTECIMIENTO', 'COMPRA',
  'COMPRA_ANULADA', 'AJUSTE_SALIDA', 'DEVOLUCION']

const TIPO_COLOR: Record<string, 'success' | 'error' | 'warning' | 'info' | 'default'> = {
  ENTRADA: 'success', AJUSTE_ENTRADA: 'info', COMPRA: 'success',
  SALIDA: 'error', SALIDA_ANULADA: 'default', MANTENIMIENTO: 'warning', ABASTECIMIENTO: 'info',
  COMPRA_ANULADA: 'default', AJUSTE_SALIDA: 'warning', DEVOLUCION: 'success'
}

export default function MovimientosPage() {
  const [rows, setRows] = useState<MovimientoStock[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [tipoFilter, setTipoFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const PAGE_SIZE = 30

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await inventarioApi.listarMovimientos(page, PAGE_SIZE, undefined, tipoFilter || undefined)
      setRows(data.items); setTotal(data.total)
    } catch { setError('Error al cargar movimientos') }
    finally { setLoading(false) }
  }, [page, tipoFilter])

  useEffect(() => { load() }, [load])

  const pages = Math.ceil(total / PAGE_SIZE)
  const esEntrada = (tipo: string) => ['ENTRADA', 'AJUSTE_ENTRADA', 'COMPRA', 'SALIDA_ANULADA', 'DEVOLUCION'].includes(tipo)

  return (
    <>
      <PageHeader title="Movimientos de stock" subtitle={`${total} registros`}/>

      <Paper sx={{ mb: 2, p: 2 }}>
        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel>Tipo de movimiento</InputLabel>
          <Select value={tipoFilter} label="Tipo de movimiento"
            onChange={e => { setTipoFilter(e.target.value); setPage(1) }}>
            <MenuItem value="">Todos</MenuItem>
            {TIPOS.map(t => <MenuItem key={t} value={t}>{etiqueta(t)}</MenuItem>)}
          </Select>
        </FormControl>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
              <TableCell>Fecha</TableCell>
              <TableCell>Producto</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell align="right">Cantidad</TableCell>
              <TableCell align="right">Había</TableCell>
              <TableCell align="right">Quedó</TableCell>
              <TableCell>Observación</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={28}/></TableCell></TableRow>
            ) : rows.length === 0 ? <FilaVacia cols={7}/> : rows.map(r => (
              <TableRow key={r.id} hover>
                <TableCell>{new Date(r.fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}</TableCell>
                <TableCell>{r.productoNombre ?? '—'}</TableCell>
                <TableCell><Chip label={etiqueta(r.tipo)} size="small" color={TIPO_COLOR[r.tipo] ?? 'default'} variant="outlined"/></TableCell>
                <TableCell align="right">
                  <Typography fontWeight={600} sx={{ color: esEntrada(r.tipo) ? '#2e7d32' : '#d32f2f' }}>
                    {esEntrada(r.tipo) ? '+' : '-'}{numero(Math.abs(r.cantidad))}
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>{numero(r.stockAnterior)}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>{numero(r.stockNuevo)}</TableCell>
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{[r.numeroGuia && `Guía ${r.numeroGuia}`, observacionTexto(r.observacion)].filter(Boolean).join(' — ') || '—'}</TableCell>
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
    </>
  )
}
