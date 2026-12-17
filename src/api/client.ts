import axios from 'axios'

const api = axios.create({ baseURL: '/api/v1' })

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  r => {
    // Algunas listas llegan completas desde el servidor: aqui se muestra solo la pagina pedida
    const { page, pageSize } = r.config.params ?? {}
    if (page && pageSize && Array.isArray(r.data?.items) && r.data.items.length > pageSize)
      r.data.items = r.data.items.slice((page - 1) * pageSize, page * pageSize)
    return r
  },
  err => {
    if (err.response?.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    // Las fallas internas llegan con texto tecnico: se cambia por un mensaje que cualquiera entienda
    if (!err.response) {
      err.response = { data: { detail: 'No hay conexión con el sistema. Revisa tu red e inténtalo de nuevo.' } }
    } else if (err.response.status >= 500) {
      err.response.data = { detail: 'El sistema no pudo completar la operación. Inténtalo de nuevo; si sigue igual, avisa al encargado del sistema.' }
    }
    return Promise.reject(err)
  }
)

export default api
