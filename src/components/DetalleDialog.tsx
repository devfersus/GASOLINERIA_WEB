import { useEffect, useState } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Alert, Box, CircularProgress,
  Table, TableBody, TableCell, TableHead, TableRow, Typography, Grid
} from '@mui/material'
import api from '../api/client'
import StatusChip from './StatusChip'
import FilaVacia from './FilaVacia'
import type { DocumentoDetalle } from '../types'
import { etiqueta, medidaTexto, mensajeError, numero, soles } from '../utils/textos'

interface Props {
  /** Ruta del documento, por ejemplo "/salidas/8". Con null el cuadro esta cerrado. */
  url: string | null
  titulo: string
  onClose: () => void
  textoSinProductos?: string
}

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <Grid size={{ xs: 12, sm: 6 }}>
      <Typography variant="caption" color="text.secondary" display="block">{nombre}</Typography>
      <Typography component="div" variant="body1">{children}</Typography>
    </Grid>
  )
}

export default function DetalleDialog({ url, titulo, onClose, textoSinProductos }: Props) {
  const [doc, setDoc] = useState<DocumentoDetalle | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!url) return
    let vigente = true
    setDoc(null); setError('')
    api.get<DocumentoDetalle>(url)
      .then(r => { if (vigente) setDoc(r.data) })
      .catch(e => { if (vigente) setError(mensajeError(e, 'No se pudo cargar el detalle')) })
    return () => { vigente = false }
  }, [url])

  const conCosto = !!doc?.detalles.some(d => d.costoUnitario != null)
  const conNota = !!doc?.detalles.some(d => d.nota && d.nota !== 'Material solicitado')
  const cols = 3 + (conCosto ? 2 : 0) + (conNota ? 1 : 0)

  return (
    <Dialog open={!!url} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{titulo}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        {!doc && !error && <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress size={28}/></Box>}
        {doc && (
          <>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Dato nombre="Fecha">{new Date(doc.fecha).toLocaleDateString('es-PE')}</Dato>
              {doc.estado && <Dato nombre="Estado"><StatusChip estado={doc.estado}/></Dato>}
              {doc.equipo && <Dato nombre="Equipo">{doc.equipo}</Dato>}
              {doc.tipo && <Dato nombre="Tipo de mantenimiento">{etiqueta(doc.tipo)}</Dato>}
              {doc.lectura != null && <Dato nombre="Lectura del equipo">{numero(doc.lectura)} {medidaTexto(doc.medida)}</Dato>}
              {doc.trabajador && <Dato nombre="Trabajador">{doc.trabajador}</Dato>}
              {doc.carpeta && <Dato nombre="Carpeta">{doc.carpeta}</Dato>}
              {doc.proveedor && <Dato nombre="Proveedor">{doc.proveedor}</Dato>}
              {doc.comprobante && <Dato nombre="N° de factura o boleta">{doc.comprobante}</Dato>}
              {doc.requerimientoId != null && <Dato nombre="Requerimiento atendido">N° {doc.requerimientoId}</Dato>}
              {doc.registradoPor && <Dato nombre="Registrado por">{doc.registradoPor}</Dato>}
              {doc.observacion && <Dato nombre="Observación">{doc.observacion}</Dato>}
            </Grid>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 600, bgcolor: '#f5f5f5' } }}>
                  <TableCell>Producto</TableCell>
                  <TableCell align="right">Cantidad</TableCell>
                  <TableCell>Unidad</TableCell>
                  {conCosto && <TableCell align="right">Costo unitario</TableCell>}
                  {conCosto && <TableCell align="right">Subtotal</TableCell>}
                  {conNota && <TableCell>Nota</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {doc.detalles.length === 0 ? <FilaVacia cols={cols} texto={textoSinProductos}/> : doc.detalles.map((d, i) => (
                  <TableRow key={i}>
                    <TableCell>{d.producto ?? '—'}</TableCell>
                    <TableCell align="right">{numero(d.cantidad)}</TableCell>
                    <TableCell>{etiqueta(d.unidad)}</TableCell>
                    {conCosto && <TableCell align="right">{soles(d.costoUnitario)}</TableCell>}
                    {conCosto && <TableCell align="right">{soles(d.cantidad * (d.costoUnitario ?? 0))}</TableCell>}
                    {conNota && <TableCell>{d.nota ?? '—'}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {conCosto && (
              <Typography align="right" fontWeight={700} sx={{ mt: 2, mr: 2 }}>
                Total: {soles(doc.detalles.reduce((s, d) => s + d.cantidad * (d.costoUnitario ?? 0), 0))}
              </Typography>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions><Button variant="contained" onClick={onClose}>Cerrar</Button></DialogActions>
    </Dialog>
  )
}
