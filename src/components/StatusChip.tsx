import { Chip } from '@mui/material'
import { etiqueta } from '../utils/textos'

const COLOR_MAP: Record<string, 'default'|'warning'|'info'|'success'|'error'|'primary'> = {
  PENDIENTE: 'warning', ACEPTADO: 'info', APROBADO: 'primary',
  ENTREGADO: 'success', DEVUELTO: 'default', RECHAZADO: 'error', ANULADO: 'error',
  ACTIVA: 'success', ANULADA: 'error',
}

export default function StatusChip({ estado, texto }: { estado: string; texto?: string }) {
  return <Chip label={texto ?? etiqueta(estado)} color={COLOR_MAP[estado] ?? 'default'} size="small" variant="outlined"/>
}
