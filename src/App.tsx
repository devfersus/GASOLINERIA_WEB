import { Navigate, Route, Routes } from 'react-router-dom'
import { CircularProgress, Box } from '@mui/material'
import { useAuth } from './context/AuthContext'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import LoginPage from './pages/Auth/LoginPage'
import DashboardPage from './pages/Dashboard/DashboardPage'
import ProductosPage from './pages/Catalogo/ProductosPage'
import CategoriasPage from './pages/Catalogo/CategoriasPage'
import StockPage from './pages/Inventario/StockPage'
import EntradasPage from './pages/Inventario/EntradasPage'
import MovimientosPage from './pages/Inventario/MovimientosPage'
import SolicitudesPage from './pages/Almacen/SolicitudesPage'
import SalidasPage from './pages/Almacen/SalidasPage'
import RequerimientosPage from './pages/Compras/RequerimientosPage'
import OrdenesCompraPage from './pages/Compras/OrdenesCompraPage'
import TrabajadoresPage from './pages/Personas/TrabajadoresPage'
import CarpetasPage from './pages/Personas/CarpetasPage'
import ProveedoresPage from './pages/Personas/ProveedoresPage'
import EquiposPage from './pages/Maquinaria/EquiposPage'
import MantenimientosPage from './pages/Maquinaria/MantenimientosPage'
import CombustiblePage from './pages/Combustible/CombustiblePage'
import TanquesPage from './pages/Combustible/TanquesPage'
import UsuariosPage from './pages/Seguridad/UsuariosPage'
import PerfilesPage from './pages/Seguridad/PerfilesPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <Box sx={{ display:'flex', justifyContent:'center', alignItems:'center', height:'100vh' }}><CircularProgress/></Box>
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace/>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage/>}/>
      <Route path="/" element={<RequireAuth><Layout/></RequireAuth>}>
        <Route index element={<ErrorBoundary><DashboardPage/></ErrorBoundary>}/>
        <Route path="catalogo">
          <Route path="productos" element={<ErrorBoundary><ProductosPage/></ErrorBoundary>}/>
          <Route path="categorias" element={<ErrorBoundary><CategoriasPage/></ErrorBoundary>}/>
        </Route>
        <Route path="inventario">
          <Route path="stock" element={<ErrorBoundary><StockPage/></ErrorBoundary>}/>
          <Route path="entradas" element={<ErrorBoundary><EntradasPage/></ErrorBoundary>}/>
          <Route path="movimientos" element={<ErrorBoundary><MovimientosPage/></ErrorBoundary>}/>
        </Route>
        <Route path="almacen">
          <Route path="solicitudes" element={<ErrorBoundary><SolicitudesPage/></ErrorBoundary>}/>
          <Route path="salidas" element={<ErrorBoundary><SalidasPage/></ErrorBoundary>}/>
        </Route>
        <Route path="compras">
          <Route path="requerimientos" element={<ErrorBoundary><RequerimientosPage/></ErrorBoundary>}/>
          <Route path="ordenes" element={<ErrorBoundary><OrdenesCompraPage/></ErrorBoundary>}/>
        </Route>
        <Route path="personas">
          <Route path="trabajadores" element={<ErrorBoundary><TrabajadoresPage/></ErrorBoundary>}/>
          <Route path="carpetas" element={<ErrorBoundary><CarpetasPage/></ErrorBoundary>}/>
          <Route path="proveedores" element={<ErrorBoundary><ProveedoresPage/></ErrorBoundary>}/>
        </Route>
        <Route path="maquinaria">
          <Route path="equipos" element={<ErrorBoundary><EquiposPage/></ErrorBoundary>}/>
          <Route path="mantenimientos" element={<ErrorBoundary><MantenimientosPage/></ErrorBoundary>}/>
        </Route>
        <Route path="combustible">
          <Route index element={<ErrorBoundary><CombustiblePage/></ErrorBoundary>}/>
          <Route path="tanques" element={<ErrorBoundary><TanquesPage/></ErrorBoundary>}/>
        </Route>
        <Route path="seguridad">
          <Route path="usuarios" element={<ErrorBoundary><UsuariosPage/></ErrorBoundary>}/>
          <Route path="perfiles" element={<ErrorBoundary><PerfilesPage/></ErrorBoundary>}/>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Routes>
  )
}
