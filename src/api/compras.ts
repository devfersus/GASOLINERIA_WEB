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
