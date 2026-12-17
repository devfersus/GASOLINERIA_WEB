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
