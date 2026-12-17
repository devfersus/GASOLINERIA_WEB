/** Textos en lenguaje sencillo para lo que el sistema guarda con codigos internos. */
const ETIQUETAS: Record<string, string> = {
  PENDIENTE: 'Pendiente', ACEPTADO: 'Aceptada', APROBADO: 'Aprobado', ENTREGADO: 'Entregada',
  DEVUELTO: 'Devuelta', RECHAZADO: 'Rechazada', ANULADO: 'Anulado',
  ACTIVA: 'Vigente', ANULADA: 'Anulada',
  ENTRADA: 'Entrada', SALIDA: 'Salida', COMPRA: 'Compra', MANTENIMIENTO: 'Usado en mantenimiento',
  ABASTECIMIENTO: 'Combustible entregado', DEVOLUCION: 'Devolución',
  SALIDA_ANULADA: 'Salida anulada', COMPRA_ANULADA: 'Compra anulada',
  AJUSTE_ENTRADA: 'Ajuste (aumentó)', AJUSTE_SALIDA: 'Ajuste (disminuyó)',
  PREVENTIVO: 'Preventivo', CORRECTIVO: 'Correctivo',
}

/** "AJUSTE_ENTRADA" -> "Ajuste (aumentó)". Si el codigo no se conoce, lo muestra legible. */
export function etiqueta(codigo?: string | null): string {
  if (!codigo) return '—'
  const c = codigo.trim()
  if (ETIQUETAS[c]) return ETIQUETAS[c]
  const t = c.replace(/_/g, ' ').toLowerCase()
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** "h" -> "horas", "km" -> "km" */
export function medidaTexto(medida?: string | null): string {
  const m = (medida ?? '').trim().toLowerCase()
  return m.startsWith('k') ? 'km' : m.startsWith('h') ? 'horas' : m
}

/** Cambia las claves internas de las observaciones: "Anulacion CMP-313" -> "Anulación de la compra N° 313" */
export function observacionTexto(t?: string | null): string {
  return (t ?? '')
    .replace(/Devolucion SOL-(\d+)/g, 'Devolución de la solicitud N° $1')
    .replace(/Anulacion CMP-(\d+)/g, 'Anulación de la compra N° $1')
}

export function numero(n?: number | null, decimales = 2): string {
  return n === undefined || n === null ? '—' : n.toLocaleString('es-PE', { maximumFractionDigits: decimales })
}

export function soles(n?: number | null): string {
  return n === undefined || n === null ? '—'
    : `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** Mensaje que envio el servidor, o uno sencillo si no hay. */
export function mensajeError(e: unknown, porDefecto: string): string {
  const detalle = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  return typeof detalle === 'string' && detalle ? detalle : porDefecto
}
