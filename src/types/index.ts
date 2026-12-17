// ── Auth ──────────────────────────────────────────────────────────────────────
export interface LoginRequest { alias: string; password: string }
export interface LoginResponse { token: string; alias: string; perfilId: number; rolFuncional: string }
export interface UsuarioActual { id: number; alias: string; perfilId: number; rolFuncional: string }

// ── Shared ────────────────────────────────────────────────────────────────────
export interface PagedResult<T> { items: T[]; total: number; page: number; pageSize: number }

// ── Catálogo ──────────────────────────────────────────────────────────────────
export interface Producto {
  id: number; codigo: string; nombre: string; descripcion?: string
  costo: number; precio: number; precioMinimo: number
  categoriaId?: number; categoriaNombre?: string
  unidadMedidaId?: number; unidadMedida?: string
  subcategoriaId?: number; marcaId?: number
  afectacionIgv?: string
  controlStock: boolean; stock?: number; stockMinimo?: number; activo: boolean
}
export interface Categoria {
  id: number; nombre: string; icono?: string
  totalProductos?: number
}
export interface UnidadMedida { id: number; nombre: string; abreviatura: string }
export interface Marca { id: number; nombre: string }

// ── Inventario ────────────────────────────────────────────────────────────────
export interface StockItem {
  productoId: number; codigo: string; nombre: string; unidadMedida: string
  stock: number; stockMinimo: number; controlStock: boolean; bajoStock: boolean
  categoriaNombre?: string
}
export interface MovimientoStock {
  id: number; tipo: string; cantidad: number; costoUnitario?: number
  referencia?: string; observacion?: string; fecha: string; usuarioId: number
  productoId: number; productoNombre?: string; stockAnterior?: number; stockNuevo?: number; numeroGuia?: string
}

// ── Personas ──────────────────────────────────────────────────────────────────
export interface Trabajador {
  id: number; nombre: string; cargo?: string; dni?: string
  telefono?: string; usuarioId?: number
  carpetaId?: number | null; carpetaNombre?: string; activo: boolean
}
export interface Carpeta {
  id: number; nombre: string; responsableId?: number; clienteId?: number; activo?: boolean; salidasHoy?: number
}
export interface Proveedor {
  id: number; nombre: string; ruc?: string
  telefono?: string; correo?: string; activo?: boolean
}

// ── Almacén ───────────────────────────────────────────────────────────────────
export type EstadoSolicitud = 'PENDIENTE' | 'ACEPTADO' | 'APROBADO' | 'ENTREGADO' | 'DEVUELTO' | 'RECHAZADO' | 'ANULADO'
export interface SolicitudResumen {
  id: number; estado: EstadoSolicitud
  carpetaId?: number; nombreCarpeta?: string
  trabajadorId: number; nombreTrabajador?: string
  fechaCreacion: string; observacion?: string
}
export interface SolicitudDetalleItem {
  id: number; productoId: number; productoNombre: string
  cantidad: number; unidadMedida: string; observacion?: string
}
export interface SolicitudHistorialItem {
  estado: string; observacion?: string; fecha: string; usuarioNombre?: string
}
export interface SolicitudDetalle {
  id: number; estado: string; carpetaNombre?: string; trabajadorNombre?: string
  observacion?: string
  detalles?: SolicitudDetalleItem[]
  historial?: SolicitudHistorialItem[]
}
export interface Salida {
  id: number; fechaSalida: string; trabajadorId?: number; trabajadorNombre?: string
  carpetaId?: number; carpetaNombre?: string
  estado: 'ACTIVA' | 'ANULADA'; observacion?: string
}

// ── Compras ───────────────────────────────────────────────────────────────────
export interface RequerimientoResumen {
  id: number; estado: 'PENDIENTE' | 'APROBADO' | 'ANULADO'
  usuarioNombre?: string; observacion?: string; fechaCreacion: string
}
export interface CompraResumen {
  id: number; fecha: string; proveedorNombre?: string; numeroFactura?: string
  totalItems: number; costoTotal?: number; estado: 'ACTIVA' | 'ANULADA'
}

// ── Maquinaria ────────────────────────────────────────────────────────────────
export interface Equipo {
  id: number; codigo: string; nombre: string; clase?: string; tipo?: string
  medidaControl: string; lecturaActual: number; intervaloMantenimiento: number
  consumoCombustibleRef?: number; activo: boolean
  estadoMantenimiento?: 'OK' | 'PROXIMO' | 'VENCIDO' | 'SIN_PROGRAMA' | 'SIN_REGISTRO'
  proximoMantenimiento?: number
}
export interface Mantenimiento {
  id: number; equipoId: number; equipoNombre?: string
  lecturaAlMantener: number; medida: string; descripcion: string
  fechaRealizacion: string
  tipo?: string; repuestos?: string
}

// ── Combustible ───────────────────────────────────────────────────────────────
export interface EstadoTanque {
  tanqueId: number; nombre: string; productoId: number
  capacidadTotal: number; stockActual: number; porcentajeOcupado: number
  autonomiaDias?: number
  productoNombre?: string; alertaPct?: number; nivelBajo?: boolean; totalEntregas?: number
}
export interface Abastecimiento {
  id: number; equipoId: number; equipoNombre?: string
  tanqueId: number; tanqueNombre?: string; productoId: number
  galones: number; horasTrabajadas?: number; fechaAbastecimiento: string; observacion?: string
}

// ── Seguridad ─────────────────────────────────────────────────────────────────
export interface Usuario {
  id: number; alias: string; perfilId: number; perfilNombre?: string
  rolFuncional: string; activo: boolean
}
export interface Perfil { id: number; nombre: string; totalUsuarios?: number; esAprobador?: boolean }

// ── Detalle de documentos (salidas, compras, requerimientos, mantenimientos) ──
export interface DocumentoLinea {
  codigo?: string; producto?: string; unidad?: string; cantidad: number
  costoUnitario?: number | null; nota?: string | null
}
export interface DocumentoDetalle {
  id: number; fecha: string; estado?: string | null
  trabajador?: string | null; carpeta?: string | null; proveedor?: string | null; equipo?: string | null
  observacion?: string | null; registradoPor?: string | null; comprobante?: string | null
  importe?: number | null; requerimientoId?: number | null
  lectura?: number | null; medida?: string | null; tipo?: string | null
  detalles: DocumentoLinea[]
}
