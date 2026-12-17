import api from './client'
import type { Trabajador, Carpeta, Proveedor, PagedResult } from '../types'

export const personasApi = {
  listarTrabajadores: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Trabajador>>('/personas/trabajadores', { params: { page, pageSize, search } }),
  crearTrabajador: (data: object) => api.post('/personas/trabajadores', data),
  obtenerTrabajador: (id: number) => api.get<Trabajador>(`/personas/trabajadores/${id}`),
  actualizarTrabajador: (id: number, data: object) => api.put(`/personas/trabajadores/${id}`, data),
  listarCarpetas: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Carpeta>>('/personas/carpetas', { params: { page, pageSize, search } }),
  crearCarpeta: (data: object) => api.post('/personas/carpetas', data),
  obtenerCarpeta: (id: number) => api.get<Carpeta>(`/personas/carpetas/${id}`),
  actualizarCarpeta: (id: number, data: object) => api.put(`/personas/carpetas/${id}`, data),
  listarProveedores: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Proveedor>>('/personas/proveedores', { params: { page, pageSize, search } }),
  crearProveedor: (data: object) => api.post('/personas/proveedores', data),
  obtenerProveedor: (id: number) => api.get<Proveedor>(`/personas/proveedores/${id}`),
  actualizarProveedor: (id: number, data: object) => api.put(`/personas/proveedores/${id}`, data),
}
