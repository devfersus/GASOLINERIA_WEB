import React, { useState, useEffect } from 'react'
import { Grid, Card, CardContent, Typography, Box, Chip, List,
  ListItem, ListItemText, Divider, Alert } from '@mui/material'
import { Inventory2, Warning, PendingActions, LocalGasStation } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import KpiCard from '../../components/KpiCard'
import PageHeader from '../../components/PageHeader'
import { inventarioApi } from '../../api/inventario'
import { almacenApi } from '../../api/almacen'
import { combustibleApi } from '../../api/combustible'
import type { EstadoTanque } from '../../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stockBajo, setStockBajo] = useState(0)
  const [agotados, setAgotados] = useState(0)
  const [solicitudesPend, setSolicitudesPend] = useState(0)
  const [tanques, setTanques] = useState<EstadoTanque[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [bajo, agot, sols, tanks] = await Promise.allSettled([
          inventarioApi.listarStock(1, 1, undefined, true),
          inventarioApi.listarStock(1, 1, undefined, false, true),
          almacenApi.listarSolicitudes(1, 1, 'PENDIENTE'),
          combustibleApi.estadoTanques(),
        ])
        if (bajo.status === 'fulfilled')  setStockBajo(bajo.value.data.total)
        if (agot.status === 'fulfilled')  setAgotados(agot.value.data.total)
        if (sols.status === 'fulfilled')  setSolicitudesPend(sols.value.data.total)
        if (tanks.status === 'fulfilled') setTanques(tanks.value.data)
      } finally { setLoading(false) }
    }
    load()
  }, [])

  return (
    <>
      <PageHeader title="Inicio" subtitle="Resumen del estado del almacén"/>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="Productos por agotarse" value={stockBajo} icon={<Warning/>} color="#ed6c02" loading={loading}
            subtitle="Por debajo del stock mínimo"/>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="Productos agotados" value={agotados} icon={<Inventory2/>} color="#d32f2f" loading={loading}
            subtitle="Sin stock disponible"/>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="Solicitudes pendientes" value={solicitudesPend} icon={<PendingActions/>} color="#1976d2" loading={loading}
            subtitle="Esperan ser atendidas"/>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard title="Tanques de combustible" value={tanques.length} icon={<LocalGasStation/>} color="#2e7d32" loading={loading}
            subtitle="En uso"/>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        {/* Accesos rápidos */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Accesos rápidos</Typography>
              <Grid container spacing={1}>
                {[
                  { label: 'Ver stock', path: '/inventario/stock', color: '#1976d2' },
                  { label: 'Solicitudes', path: '/almacen/solicitudes', color: '#7b1fa2' },
                  { label: 'Registrar entrada', path: '/inventario/entradas', color: '#2e7d32' },
                  { label: 'Requerimientos', path: '/compras/requerimientos', color: '#e65100' },
                  { label: 'Maquinaria', path: '/maquinaria/equipos', color: '#01579b' },
                  { label: 'Combustible', path: '/combustible', color: '#558b2f' },
                ].map(a => (
                  <Grid size={6} key={a.path}>
                    <Box onClick={() => navigate(a.path)} sx={{
                      p: 1.5, borderRadius: 2, cursor: 'pointer', textAlign: 'center',
                      bgcolor: `${a.color}12`, border: `1px solid ${a.color}30`,
                      '&:hover': { bgcolor: `${a.color}22` }, transition: 'background .2s'
                    }}>
                      <Typography variant="body2" fontWeight={600} sx={{ color: a.color }}>{a.label}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Estado tanques */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Estado de combustible</Typography>
              {tanques.length === 0 && !loading && <Alert severity="info">No hay tanques configurados</Alert>}
              <List dense disablePadding>
                {tanques.map((t, i) => (
                  <React.Fragment key={t.tanqueId}>
                    {i > 0 && <Divider/>}
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemText
                        primary={t.nombre}
                        secondary={`${t.stockActual.toFixed(1)} / ${t.capacidadTotal.toFixed(1)} gal`}/>
                      <Box sx={{ ml: 2, minWidth: 100 }}>
                        <Box sx={{ height: 8, bgcolor: '#e0e0e0', borderRadius: 4, overflow: 'hidden' }}>
                          <Box sx={{ height: '100%', width: `${Math.min(t.porcentajeOcupado, 100)}%`,
                            bgcolor: t.nivelBajo ? '#d32f2f' : '#2e7d32',
                            borderRadius: 4, transition: 'width .3s' }}/>
                        </Box>
                        <Typography variant="caption" color="text.secondary">{t.porcentajeOcupado}%</Typography>
                      </Box>
                    </ListItem>
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  )
}


