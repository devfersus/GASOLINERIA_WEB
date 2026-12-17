import api from './client'
import type { Producto, Categoria, UnidadMedida, Marca, PagedResult } from '../types'

export const catalogoApi = {
  listarProductos: (page = 1, pageSize = 20, search?: string, categoriaId?: number) =>
    api.get<PagedResult<Producto>>('/productos', { params: { page, pageSize, search, categoriaId } }),
  obtenerProducto: (id: number) => api.get<Producto>(`/productos/${id}`),
  crearProducto: (data: Partial<Producto>) => api.post('/productos', data),
  actualizarProducto: (id: number, data: Partial<Producto>) => api.put(`/productos/${id}`, data),
  listarCategorias: (page = 1, pageSize = 500, search?: string) =>
    api.get<PagedResult<Categoria>>('/categorias', { params: { page, pageSize, search } }),
  crearCategoria: (data: Partial<Categoria>) => api.post('/categorias', data),
  obtenerCategoria: (id: number) => api.get<Categoria>(`/categorias/${id}`),
  actualizarCategoria: (id: number, data: Partial<Categoria>) => api.put(`/categorias/${id}`, data),
  listarUnidades: () => api.get<UnidadMedida[]>('/catalogos/unidades'),
  listarMarcas: () => api.get<Marca[]>('/catalogos/marcas'),
}
