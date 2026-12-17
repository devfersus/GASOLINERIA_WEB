import { Component } from 'react'
import type { ReactNode } from 'react'
import { Box, Typography, Button } from '@mui/material'
import { ErrorOutline } from '@mui/icons-material'

interface Props { children: ReactNode }
interface State { hasError: boolean; message: string }

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : 'Error inesperado'
    return { hasError: true, message }
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: '60vh', gap: 2, color: 'text.secondary' }}>
          <ErrorOutline sx={{ fontSize: 56, color: 'error.main' }}/>
          <Typography variant="h6">Ocurrió un error al cargar esta sección</Typography>
          <Typography variant="body2">{this.state.message}</Typography>
          <Button variant="outlined" onClick={() => this.setState({ hasError: false, message: '' })}>
            Reintentar
          </Button>
        </Box>
      )
    }
    return this.props.children
  }
}
