import api from './client'
import type { Usuario, Perfil, PagedResult } from '../types'

export const seguridadApi = {
  listarUsuarios: (page = 1, pageSize = 20, search?: string) =>
    api.get<PagedResult<Usuario>>('/seguridad/usuarios', { params: { page, pageSize, search } }),
  crearUsuario: (data: object) => api.post('/seguridad/usuarios', data),
  obtenerUsuario: (id: number) => api.get<Usuario>(`/seguridad/usuarios/${id}`),
  actualizarUsuario: (id: number, data: object) => api.put(`/seguridad/usuarios/${id}`, data),
  listarPerfiles: (page = 1, pageSize = 20) =>
    api.get<PagedResult<Perfil>>('/seguridad/perfiles', { params: { page, pageSize } }),
  crearPerfil: (data: object) => api.post('/seguridad/perfiles', data),
  obtenerPerfil: (id: number) => api.get<Perfil>(`/seguridad/perfiles/${id}`),
  actualizarPerfil: (id: number, data: object) => api.put(`/seguridad/perfiles/${id}`, data),
}
