import { Card, CardContent, Typography, Box, Skeleton } from '@mui/material'

interface Props {
  title: string; value: string | number; subtitle?: string
  icon: React.ReactNode; color?: string; loading?: boolean
}

export default function KpiCard({ title, value, subtitle, icon, color = '#1976d2', loading }: Props) {
  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="body2" color="text.secondary" fontWeight={500}>{title}</Typography>
            {loading
              ? <Skeleton width={80} height={40}/>
              : <Typography variant="h4" fontWeight={700} sx={{ mt: 0.5 }}>{value}</Typography>}
            {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
          </Box>
          <Box sx={{ bgcolor: `${color}18`, p: 1.5, borderRadius: 2, color }}>
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  )
}
