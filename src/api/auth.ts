import api from './client'
import type { LoginRequest, LoginResponse, UsuarioActual } from '../types'

export const authApi = {
  login: (data: LoginRequest) => api.post<LoginResponse>('/auth/login', data),
  me: () => api.get<UsuarioActual>('/auth/me'),
  cambiarPassword: (data: { usuarioId: number; passwordActual: string; passwordNuevo: string }) =>
    api.post('/auth/cambiar-password', data),
}
