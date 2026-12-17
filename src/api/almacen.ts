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
