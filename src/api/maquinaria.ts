import api from './client'
import type { Equipo, Mantenimiento, PagedResult } from '../types'

export const maquinariaApi = {
  listarEquipos: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Equipo>>('/equipos', { params: { page, pageSize, search } }),
  crearEquipo: (data: object) => api.post('/equipos', data),
  obtenerEquipo: (id: number) => api.get<Equipo>(`/equipos/${id}`),
  actualizarEquipo: (id: number, data: object) => api.put(`/equipos/${id}`, data),
  listarMantenimientos: (page = 1, pageSize = 20) =>
    api.get<PagedResult<Mantenimiento>>('/mantenimientos', { params: { page, pageSize } }),
  registrarMantenimiento: (data: object) => api.post('/mantenimientos', data),
}
