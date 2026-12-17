import api from './client'
import type { EstadoTanque, Abastecimiento, PagedResult } from '../types'

export const combustibleApi = {
  estadoTanques: () => api.get<EstadoTanque[]>('/combustible/tanques'),
  obtenerTanque: (id: number) => api.get<EstadoTanque>(`/combustible/tanques/${id}`),
  crearTanque: (data: object) => api.post('/combustible/tanques', data),
  actualizarTanque: (id: number, data: object) => api.put(`/combustible/tanques/${id}`, data),
  eliminarTanque: (id: number) => api.delete(`/combustible/tanques/${id}`),
  listarAbastecimientos: (page = 1, pageSize = 20) =>
    api.get<PagedResult<Abastecimiento>>('/combustible/abastecimientos', { params: { page, pageSize } }),
  registrarAbastecimiento: (data: object) => api.post('/combustible/abastecimientos', data),
}
