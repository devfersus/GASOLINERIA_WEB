import { useState, useEffect, useRef, useCallback } from 'react'
import { Autocomplete, TextField, CircularProgress } from '@mui/material'
import { catalogoApi } from '../api/catalogo'
import type { Producto } from '../types'

interface Props {
  value?: number
  onChange: (productoId: number, producto?: Producto | null) => void
  label?: string
  size?: 'small' | 'medium'
  fullWidth?: boolean
  disabled?: boolean
}

export default function ProductoAutocomplete({
  value, onChange, label = 'Producto (escribe para buscar)', size = 'medium', fullWidth = true, disabled
}: Props) {
  const [options, setOptions] = useState<Producto[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<Producto | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  const search = useCallback(async (term: string) => {
    setLoading(true)
    try {
      const { data } = await catalogoApi.listarProductos(1, 30, term || undefined)
      setOptions(data.items ?? [])
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [])

  // Load initial options (empty search)
  useEffect(() => { search('') }, [search])

  // Reset selected when value changes externally (e.g. form reset)
  useEffect(() => {
    if (!value) { setSelected(null); return }
    // If current selected matches, nothing to do
    if (selected?.id === value) return
    // Try to find in loaded options
    const found = options.find(o => o.id === value)
    if (found) { setSelected(found); return }
    // No esta entre las opciones cargadas (al editar): se pide su ficha
    let vigente = true
    catalogoApi.obtenerProducto(value).then(r => { if (vigente) setSelected(r.data) }).catch(() => {})
    return () => { vigente = false }
  }, [value, options])

  const handleInputChange = (_: unknown, newInput: string, reason: string) => {
    setInputValue(newInput)
    if (reason !== 'input') return
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => search(newInput), 300)
  }

  return (
    <Autocomplete
      options={options}
      value={selected}
      inputValue={inputValue}
      loading={loading}
      disabled={disabled}
      getOptionLabel={o => o.codigo ? `${o.nombre} (${o.codigo})` : o.nombre}
      getOptionKey={o => o.id}
      isOptionEqualToValue={(opt, val) => opt.id === val.id}
      filterOptions={x => x}
      onInputChange={handleInputChange}
      onChange={(_, v) => { setSelected(v); onChange(v?.id ?? 0, v) }}
      renderInput={params => (
        <TextField {...params} label={label} size={size} fullWidth={fullWidth}
          slotProps={{ input: { ...params.InputProps, endAdornment: (
            <>{loading ? <CircularProgress color="inherit" size={18}/> : null}{params.InputProps.endAdornment}</>
          )}}}/>
      )}
      noOptionsText="No se encontró ningún producto"
      loadingText="Buscando..."
    />
  )
}
