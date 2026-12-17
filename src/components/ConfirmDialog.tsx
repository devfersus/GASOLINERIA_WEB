import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material'

interface Props {
  open: boolean; title: string; message: string
  onConfirm: () => void; onCancel: () => void
  confirmLabel?: string; loading?: boolean
}

export default function ConfirmDialog({ open, title, message, onConfirm, onCancel, confirmLabel = 'Confirmar', loading }: Props) {
  return (
    <Dialog open={open} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><Typography>{message}</Typography></DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={loading}>Cancelar</Button>
        <Button variant="contained" onClick={onConfirm} disabled={loading}>{confirmLabel}</Button>
      </DialogActions>
    </Dialog>
  )
}
