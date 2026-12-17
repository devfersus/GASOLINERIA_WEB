import { TableCell, TableRow } from '@mui/material'

export default function FilaVacia({ cols, texto = 'No hay registros para mostrar' }: { cols: number; texto?: string }) {
  return (
    <TableRow>
      <TableCell colSpan={cols} align="center" sx={{ py: 4, color: 'text.secondary' }}>{texto}</TableCell>
    </TableRow>
  )
}
