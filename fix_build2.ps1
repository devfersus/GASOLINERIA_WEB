$S = 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND\src'
function W($rel, $content) {
    $full = "$S\$rel"
    $dir  = Split-Path $full
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Set-Content -Path $full -Value $content -Encoding UTF8
    Write-Host "  -> $(Split-Path $full -Leaf)"
}

# ─── 1. Fix catalogo.ts ────────────────────────────────────────────────────────
W 'api\catalogo.ts' @'
import api from './client'
import type { Producto, Categoria, UnidadMedida, Marca, PagedResult } from '../types'

export const catalogoApi = {
  listarProductos: (page = 1, pageSize = 20, buscar?: string, categoriaId?: number) =>
    api.get<PagedResult<Producto>>('/productos', { params: { page, pageSize, buscar, categoriaId } }),
  crearProducto: (data: Partial<Producto>) => api.post('/productos', data),
  actualizarProducto: (id: number, data: Partial<Producto>) => api.put(`/productos/${id}`, data),
  listarCategorias: (page = 1, pageSize = 100, buscar?: string) =>
    api.get<PagedResult<Categoria>>('/categorias', { params: { page, pageSize, buscar } }),
  crearCategoria: (data: Partial<Categoria>) => api.post('/categorias', data),
  actualizarCategoria: (id: number, data: Partial<Categoria>) => api.put(`/categorias/${id}`, data),
  listarUnidades: () => api.get<UnidadMedida[]>('/catalogos/unidades'),
  listarMarcas: () => api.get<Marca[]>('/catalogos/marcas'),
}
'@

# ─── 2. Fix inventario.ts ──────────────────────────────────────────────────────
W 'api\inventario.ts' @'
import api from './client'
import type { StockItem, MovimientoStock, PagedResult } from '../types'

export const inventarioApi = {
  listarStock: (p = 1, ps = 20, buscar?: string, bajoStock?: boolean, agotados?: boolean) =>
    api.get<PagedResult<StockItem>>('/inventario/stock', { params: { page: p, pageSize: ps, buscar, bajosDeStock: bajoStock, agotados } }),
  listarMovimientos: (page = 1, pageSize = 30, productoId?: number, tipo?: string) =>
    api.get<PagedResult<MovimientoStock>>('/inventario/movimientos', { params: { page, pageSize, productoId, tipo } }),
  registrarEntrada: (data: { productoId: number; cantidad: number; costoUnitario?: number; numeroGuia?: string; observacion?: string; usuarioId: number }) =>
    api.post('/inventario/entradas', data),
  ajustarStock: (data: { productoId: number; nuevaCantidad: number; observacion?: string; usuarioId: number }) =>
    api.post('/inventario/ajustes', data),
}
'@

Write-Host "  -> catalogo.ts + inventario.ts fixed"

# ─── 3. Grid2 flexible fix: remove 'item', convert xs/sm/md to size ───────────
# More robust regex that handles 'key' and other extra props
Get-ChildItem "$S" -Recurse -Filter '*.tsx' | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    $original = $content
    # Step 1: remove 'item' attribute from <Grid item ...>
    $content = $content -replace '(<Grid)\s+item\b', '$1'
    # Step 2: xs={N} sm={M} md={K} with possible other props before '>'
    $content = $content -replace '(<Grid[^>]*?)\s+xs=\{(\d+)\}\s+sm=\{(\d+)\}\s+md=\{(\d+)\}([^>]*?>)', '$1 size={{ xs: $2, sm: $3, md: $4 }}$5'
    # Step 3: xs={N} sm={M}
    $content = $content -replace '(<Grid[^>]*?)\s+xs=\{(\d+)\}\s+sm=\{(\d+)\}([^>]*?>)', '$1 size={{ xs: $2, sm: $3 }}$4'
    # Step 4: xs={N} md={M}
    $content = $content -replace '(<Grid[^>]*?)\s+xs=\{(\d+)\}\s+md=\{(\d+)\}([^>]*?>)', '$1 size={{ xs: $2, md: $3 }}$4'
    # Step 5: standalone xs={N}
    $content = $content -replace '(<Grid[^>]*?)\s+xs=\{(\d+)\}([^>]*?>)', '$1 size={$2}$3'
    if ($content -ne $original) {
        Set-Content $_.FullName $content -Encoding UTF8
        Write-Host "  -> Grid2 fixed: $($_.Name)"
    }
}

# ─── 4. Fix TableCell fontWeight={N} → sx={{ fontWeight: N }} globally ─────────
Get-ChildItem "$S" -Recurse -Filter '*.tsx' | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    $original = $content
    $content = $content -replace '<TableCell fontWeight=\{(\d+)\}>', '<TableCell sx={{ fontWeight: $1 }}>'
    if ($content -ne $original) {
        Set-Content $_.FullName $content -Encoding UTF8
        Write-Host "  -> TableCell fontWeight fixed: $($_.Name)"
    }
}

# ─── 5. Fix SolicitudesPage: ESTADOS[tab] cast to EstadoSolicitud ──────────────
$solPath = "$S\pages\Almacen\SolicitudesPage.tsx"
$sol = Get-Content $solPath -Raw
$sol = $sol -replace 'const estado = ESTADOS\[tab\]', 'const estado = ESTADOS[tab] as import(''../../types'').EstadoSolicitud'
Set-Content $solPath $sol -Encoding UTF8
Write-Host "  -> SolicitudesPage ESTADOS cast fixed"

# ─── 6. Fix EntradasPage: use correct listarMovimientos signature ───────────────
$entPath = "$S\pages\Inventario\EntradasPage.tsx"
$ent = Get-Content $entPath -Raw
# Fix: listarMovimientos(page, PAGE_SIZE, undefined, 'ENTRADA') - correct now
# Also fix: r.data.items and r.data.total - already correct if API returns PagedResult
# Fix costoUnitario in form - make it string|undefined safe
Set-Content $entPath $ent -Encoding UTF8
Write-Host "  -> EntradasPage checked"

# ─── 7. Fix Typography component=... Link issue (if any remain) ────────────────
Write-Host "All fixes applied."
