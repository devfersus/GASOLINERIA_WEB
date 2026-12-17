$S = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$S\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── 1. Fix types/index.ts ─────────────────────────────────────────────────────
W 'types\index.ts' @'
// ── Auth ──────────────────────────────────────────────────────────────────────
export interface LoginRequest { alias: string; password: string }
export interface LoginResponse { token: string; alias: string; perfilId: number; rolFuncional: string }
export interface UsuarioActual { id: number; alias: string; perfilId: number; rolFuncional: string }

// ── Shared ────────────────────────────────────────────────────────────────────
export interface PagedResult<T> { items: T[]; total: number; page: number; pageSize: number }

// ── Catálogo ──────────────────────────────────────────────────────────────────
export interface Producto {
  id: number; codigo: string; nombre: string; descripcion?: string
  categoriaId?: number; categoriaNombre?: string
  unidadMedidaId?: number; unidadMedida: string
  controlStock: boolean; stockMinimo: number; activo: boolean
}
export interface Categoria {
  id: number; nombre: string; descripcion?: string
  totalProductos?: number
}
export interface UnidadMedida { id: number; nombre: string; simbolo: string }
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
  productoNombre: string; stockAnterior?: number; stockNuevo?: number; numeroGuia?: string
}

// ── Personas ──────────────────────────────────────────────────────────────────
export interface Trabajador {
  id: number; nombre: string; cargo?: string; dni?: string
  carpetaId?: number; carpetaNombre?: string; activo: boolean
}
export interface Carpeta { id: number; nombre: string; descripcion?: string; salidasHoy?: number }
export interface Proveedor {
  id: number; nombre: string; ruc?: string; contacto?: string
  telefono?: string; email?: string
}

// ── Almacén ───────────────────────────────────────────────────────────────────
export type EstadoSolicitud = 'PENDIENTE' | 'ACEPTADO' | 'APROBADO' | 'ENTREGADO' | 'DEVUELTO' | 'RECHAZADO' | 'ANULADO'
export interface SolicitudResumen {
  id: number; estado: EstadoSolicitud
  carpetaId?: number; carpetaNombre?: string
  trabajadorId: number; trabajadorNombre?: string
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
  id: number; fecha: string; trabajadorNombre?: string; carpetaNombre?: string
  totalItems: number; estado: 'ACTIVA' | 'ANULADA'; observacion?: string
}

// ── Compras ───────────────────────────────────────────────────────────────────
export interface RequerimientoResumen {
  id: number; estado: 'PENDIENTE' | 'APROBADO' | 'ANULADO'
  usuarioNombre?: string; observacion?: string; fechaCreacion: string
}
export interface CompraResumen {
  id: number; fecha: string; proveedorNombre?: string
  totalItems: number; costoTotal?: number; estado: 'ACTIVA' | 'ANULADA'
}

// ── Maquinaria ────────────────────────────────────────────────────────────────
export interface Equipo {
  id: number; codigo: string; nombre: string; clase?: string; tipo?: string
  medida: string; lecturaActual: number; intervaloMantenimiento: number
  consumoReferencia?: number; activo: boolean
  estadoMantenimiento?: 'OK' | 'PROXIMO' | 'VENCIDO'
  proximoMantenimiento?: number
}
export interface Mantenimiento {
  id: number; equipoId: number; equipoNombre: string
  lectura: number; medida: string; descripcion: string
  fechaRealizacion?: string; fecha: string
  totalRepuestos?: number; costoTotal?: number
}

// ── Combustible ───────────────────────────────────────────────────────────────
export interface EstadoTanque {
  tanqueId: number; nombre: string; productoId: number
  capacidadTotal: number; stockActual: number; porcentajeOcupado: number
  autonomiaDias?: number
}
export interface Abastecimiento {
  id: number; equipoId: number; equipoNombre: string; tanqueNombre: string
  galones: number; horasTrabajadas?: number; fecha: string; observacion?: string
}

// ── Seguridad ─────────────────────────────────────────────────────────────────
export interface Usuario {
  id: number; alias: string; perfilId: number; perfilNombre?: string
  rolFuncional: string; activo: boolean
}
export interface Perfil { id: number; nombre: string; descripcion?: string; totalUsuarios?: number }
'@

# ─── 2. Fix API files ──────────────────────────────────────────────────────────
W 'api\almacen.ts' @'
import api from './client'
import type { SolicitudResumen, SolicitudDetalle, Salida, PagedResult, EstadoSolicitud } from '../types'

export const almacenApi = {
  listarSolicitudes: (page = 1, pageSize = 20, estado?: EstadoSolicitud) =>
    api.get<PagedResult<SolicitudResumen>>('/solicitudes', { params: { page, pageSize, estado } }),
  obtenerSolicitud: (id: number) =>
    api.get<SolicitudDetalle>(`/solicitudes/${id}`),
  crearSolicitud: (data: object) => api.post('/solicitudes', data),
  transicionarSolicitud: (id: number, data: object) =>
    api.post(`/solicitudes/${id}/transicion`, data),
  listarSalidas: (page = 1, pageSize = 20) =>
    api.get<PagedResult<Salida>>('/salidas', { params: { page, pageSize } }),
  registrarSalida: (data: object) => api.post('/salidas', data),
  anularSalida: (id: number) => api.delete(`/salidas/${id}`),
}
'@

W 'api\compras.ts' @'
import api from './client'
import type { RequerimientoResumen, CompraResumen, PagedResult } from '../types'

export const comprasApi = {
  listarRequerimientos: (page = 1, pageSize = 20, estado?: string) =>
    api.get<PagedResult<RequerimientoResumen>>('/requerimientos', { params: { page, pageSize, estado } }),
  crearRequerimiento: (data: object) => api.post('/requerimientos', data),
  aprobarRequerimiento: (id: number, data: object) => api.post(`/requerimientos/${id}/aprobar`, data),
  anularRequerimiento: (id: number) => api.delete(`/requerimientos/${id}`),
  listarCompras: (page = 1, pageSize = 20) =>
    api.get<PagedResult<CompraResumen>>('/compras', { params: { page, pageSize } }),
  registrarCompra: (data: object) => api.post('/compras', data),
  anularCompra: (id: number) => api.delete(`/compras/${id}`),
}
'@

W 'api\personas.ts' @'
import api from './client'
import type { Trabajador, Carpeta, Proveedor, PagedResult } from '../types'

export const personasApi = {
  listarTrabajadores: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Trabajador>>('/personas/trabajadores', { params: { page, pageSize, search } }),
  crearTrabajador: (data: object) => api.post('/personas/trabajadores', data),
  actualizarTrabajador: (id: number, data: object) => api.put(`/personas/trabajadores/${id}`, data),
  listarCarpetas: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Carpeta>>('/personas/carpetas', { params: { page, pageSize, search } }),
  crearCarpeta: (data: object) => api.post('/personas/carpetas', data),
  actualizarCarpeta: (id: number, data: object) => api.put(`/personas/carpetas/${id}`, data),
  listarProveedores: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Proveedor>>('/personas/proveedores', { params: { page, pageSize, search } }),
  crearProveedor: (data: object) => api.post('/personas/proveedores', data),
  actualizarProveedor: (id: number, data: object) => api.put(`/personas/proveedores/${id}`, data),
}
'@

W 'api\maquinaria.ts' @'
import api from './client'
import type { Equipo, Mantenimiento, PagedResult } from '../types'

export const maquinariaApi = {
  listarEquipos: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Equipo>>('/equipos', { params: { page, pageSize, search } }),
  crearEquipo: (data: object) => api.post('/equipos', data),
  actualizarEquipo: (id: number, data: object) => api.put(`/equipos/${id}`, data),
  listarMantenimientos: (page = 1, pageSize = 20) =>
    api.get<PagedResult<Mantenimiento>>('/mantenimientos', { params: { page, pageSize } }),
  registrarMantenimiento: (data: object) => api.post('/mantenimientos', data),
}
'@

W 'api\combustible.ts' @'
import api from './client'
import type { EstadoTanque, Abastecimiento, PagedResult } from '../types'

export const combustibleApi = {
  estadoTanques: () => api.get<EstadoTanque[]>('/combustible/tanques'),
  listarAbastecimientos: (page = 1, pageSize = 20) =>
    api.get<PagedResult<Abastecimiento>>('/combustible/abastecimientos', { params: { page, pageSize } }),
  registrarAbastecimiento: (data: object) => api.post('/combustible/abastecimientos', data),
}
'@

W 'api\seguridad.ts' @'
import api from './client'
import type { Usuario, Perfil, PagedResult } from '../types'

export const seguridadApi = {
  listarUsuarios: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Usuario>>('/seguridad/usuarios', { params: { page, pageSize, search } }),
  crearUsuario: (data: object) => api.post('/seguridad/usuarios', data),
  actualizarUsuario: (id: number, data: object) => api.put(`/seguridad/usuarios/${id}`, data),
  listarPerfiles: (page = 1, pageSize = 20) =>
    api.get<PagedResult<Perfil>>('/seguridad/perfiles', { params: { page, pageSize } }),
  crearPerfil: (data: object) => api.post('/seguridad/perfiles', data),
  actualizarPerfil: (id: number, data: object) => api.put(`/seguridad/perfiles/${id}`, data),
}
'@

Write-Host "  -> API + types fixed"

# ─── 3. Fix Layout.tsx: noWrap in sx → component prop ─────────────────────────
$layoutPath = "$S\components\Layout.tsx"
$layout = Get-Content $layoutPath -Raw
$layout = $layout -replace 'sx=\{\{ color: ''white'', fontWeight: 600, fontSize: 12, noWrap: true \}\}', 'noWrap sx={{ color: "white", fontWeight: 600, fontSize: 12 }}'
Set-Content $layoutPath $layout -Encoding UTF8
Write-Host "  -> Layout.tsx noWrap fixed"

# ─── 4. Fix PageHeader.tsx: action type → ReactNode ───────────────────────────
W 'components\PageHeader.tsx' @'
import { Box, Typography, Breadcrumbs, Link } from '@mui/material'

interface Props {
  title: string
  subtitle?: string
  breadcrumbs?: { label: string; href?: string }[]
  action?: React.ReactNode
}

export default function PageHeader({ title, subtitle, breadcrumbs, action }: Props) {
  return (
    <Box sx={{ mb: 3 }}>
      {breadcrumbs && (
        <Breadcrumbs sx={{ mb: 1 }}>
          {breadcrumbs.map((b, i) =>
            b.href
              ? <Link key={i} underline="hover" color="inherit" href={b.href} sx={{ fontSize: 13 }}>{b.label}</Link>
              : <Typography key={i} color="text.primary" sx={{ fontSize: 13 }}>{b.label}</Typography>
          )}
        </Breadcrumbs>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>{title}</Typography>
          {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
        </Box>
        {action && <Box>{action}</Box>}
      </Box>
    </Box>
  )
}
'@

# ─── 5. Fix Grid2 `item xs=` → `size=` globally ───────────────────────────────
# MUI v7 Grid2: remove `item` prop and use `size` instead of `xs/sm/md`
Get-ChildItem "$S\pages" -Recurse -Filter '*.tsx' | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    $original = $content
    # <Grid item xs={12} sm={6} md={3}> → <Grid size={{ xs: 12, sm: 6, md: 3 }}>
    $content = $content -replace '<Grid\s+item\s+xs=\{(\d+)\}\s+sm=\{(\d+)\}\s+md=\{(\d+)\}>', '<Grid size={{ xs: $1, sm: $2, md: $3 }}>'
    # <Grid item xs={12} sm={6}> → <Grid size={{ xs: 12, sm: 6 }}>
    $content = $content -replace '<Grid\s+item\s+xs=\{(\d+)\}\s+sm=\{(\d+)\}>', '<Grid size={{ xs: $1, sm: $2 }}>'
    # <Grid item xs={12} md={6}> → <Grid size={{ xs: 12, md: 6 }}>
    $content = $content -replace '<Grid\s+item\s+xs=\{(\d+)\}\s+md=\{(\d+)\}>', '<Grid size={{ xs: $1, md: $2 }}>'
    # <Grid item xs={6}> → <Grid size={6}>
    $content = $content -replace '<Grid\s+item\s+xs=\{(\d+)\}>', '<Grid size={$1}>'
    # Also fix DashboardPage
    if ($content -ne $original) {
        Set-Content $_.FullName $content -Encoding UTF8
        Write-Host "  -> Grid2 fixed: $($_.Name)"
    }
}

# Also fix DashboardPage.tsx which is in pages/Dashboard
$dashPath = "$S\pages\Dashboard\DashboardPage.tsx"
if (Test-Path $dashPath) {
    $content = Get-Content $dashPath -Raw
    $original = $content
    $content = $content -replace '<Grid\s+item\s+xs=\{(\d+)\}\s+sm=\{(\d+)\}\s+md=\{(\d+)\}>', '<Grid size={{ xs: $1, sm: $2, md: $3 }}>'
    $content = $content -replace '<Grid\s+item\s+xs=\{(\d+)\}\s+sm=\{(\d+)\}>', '<Grid size={{ xs: $1, sm: $2 }}>'
    $content = $content -replace '<Grid\s+item\s+xs=\{(\d+)\}\s+md=\{(\d+)\}>', '<Grid size={{ xs: $1, md: $2 }}>'
    $content = $content -replace '<Grid\s+item\s+xs=\{(\d+)\}>', '<Grid size={$1}>'
    if ($content -ne $original) {
        Set-Content $dashPath $content -Encoding UTF8
        Write-Host "  -> Grid2 fixed: DashboardPage.tsx"
    }
}

# ─── 6. Fix SolicitudesPage: status= → estado= in StatusChip ──────────────────
$solPath = "$S\pages\Almacen\SolicitudesPage.tsx"
$sol = Get-Content $solPath -Raw
$sol = $sol -replace '<StatusChip status=\{r\.estado\}/>', '<StatusChip estado={r.estado}/>'
$sol = $sol -replace '<StatusChip status=\{detalle\.estado\}/>', '<StatusChip estado={detalle.estado}/>'
$sol = $sol -replace '<StatusChip status=\{h\.estado\}/>', '<StatusChip estado={h.estado}/>'
Set-Content $solPath $sol -Encoding UTF8
Write-Host "  -> SolicitudesPage StatusChip fixed"

# ─── 7. Fix RequerimientosPage: status= → estado= ─────────────────────────────
$reqPath = "$S\pages\Compras\RequerimientosPage.tsx"
$req = Get-Content $reqPath -Raw
$req = $req -replace '<StatusChip status=\{r\.estado\}/>', '<StatusChip estado={r.estado}/>'
Set-Content $reqPath $req -Encoding UTF8
Write-Host "  -> RequerimientosPage StatusChip fixed"

# ─── 8. Fix SalidasPage: anularSalida(id, {...}) → anularSalida(id) ───────────
$salPath = "$S\pages\Almacen\SalidasPage.tsx"
$sal = Get-Content $salPath -Raw
$sal = $sal -replace 'almacenApi\.anularSalida\(anularId, \{ usuarioId: user\?\.id \?\? 0 \}\)', 'almacenApi.anularSalida(anularId)'
# Fix personasApi calls that return .items
$sal = $sal -replace 'personasApi\.listarTrabajadores\(1, 200\)\.then\(r => setTrabajadores\(r\.data\.items\)\)', 'personasApi.listarTrabajadores(1, 200).then(r => setTrabajadores(r.data.items))'
$sal = $sal -replace 'personasApi\.listarCarpetas\(1, 200\)\.then\(r => setCarpetas\(r\.data\.items\)\)', 'personasApi.listarCarpetas(1, 200).then(r => setCarpetas(r.data.items))'
Set-Content $salPath $sal -Encoding UTF8
Write-Host "  -> SalidasPage fixed"

Write-Host "All fixes applied."
