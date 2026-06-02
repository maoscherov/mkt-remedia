'use client'

import { useState, useMemo } from 'react'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// ─── Data ─────────────────────────────────────────────────────────────────────

const PROVINCIAS_CIUDADES: Record<string, string[]> = {
  'Santa Fe': [
    'Acebal', 'Alcorta', 'Aldao', 'Alvarez', 'Alvear', 'Andino', 'Arequito', 'Armstrong',
    'Arroyo Seco', 'Bigand', 'Bombal', 'Bustinza', 'Capitán Bermúdez', 'Carcaraña',
    'Carlos Pellegrini', 'Casilda', 'Cañada Rosquín', 'Cañada de Gómez', 'Chabas',
    'Chapuy', 'Chovet', 'Coronda', 'Correa', 'El Trébol', 'Elortondo', 'Esperanza',
    'Firmat', 'Fray Luis Beltrán', 'Fuentes', 'Funes', 'General Gelly',
    'Granadero Baigorria', 'Gálvez', 'Hughes', 'La Carolina', 'Las Parejas',
    'Las Rosas', 'Los Cardos', 'Los Molinos', 'Luis Palacios', 'María Juana',
    'María Teresa', 'Monje', 'Murphy', 'Muñoz', 'Máximo Paz', 'Oliveros',
    'Pavón Arriba', 'Peyrano', 'Piamonte', 'Pueblo Esther', 'Puerto Gral. San Martín',
    'Pujato', 'Pérez', 'Ricardone', 'Roldán', 'Rosario', 'Rueda', 'Rufino',
    'Salto Grande', 'San Genaro', 'San Gregorio', 'San Javier', 'San Jerónimo Sud',
    'San Jorge', 'San José de la Esquina', 'San Lorenzo', 'Santa Fe', 'Santa Isabel',
    'Santa Teresa', 'Santo Tomé', 'Sastre', 'Serodino', 'Soldini', 'Teodelina',
    'Timbúes', 'Totoras', 'Venado Tuerto', 'Villa Cañas', 'Villa Constitución',
    'Villa Eloisa', 'Villa Gobernador Gálvez', 'Zavalla',
  ],
  'Buenos Aires': [
    'Acevedo', 'Alsina', 'Baradero', 'Campana', 'Colón', 'El Socorro',
    'Gobernador Castro', 'Mariano Alfonzo', 'Pergamino', 'Pérez Millán',
    'Ramallo', 'San Nicolás de los Arroyos', 'San Pedro', 'Zárate',
  ],
  'Entre Ríos': [
    'Chajarí', 'Concepción del Uruguay', 'Crespo', 'Diamante', 'General Galarza',
    'Gualeguay', 'La Paz', 'Lucas González', 'Nogoya', 'Paraná', 'Victoria', 'Villaguay',
  ],
  'Córdoba': ['Córdoba'],
}

const HORARIO_OPTIONS = [
  { value: 'extendido', label: 'Abre sábados' },
  { value: '24hs',      label: '24 horas' },
  { value: 'domingos',  label: 'Abre domingos' },
]

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SegmentShape {
  provincias:  string[]
  ciudades:    string[]
  facturacion: string[]
  horario:     string[]
  radioKm:     number | null
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CheckPill({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors',
        checked
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-white text-muted-foreground border-border hover:border-gray-300 hover:text-gray-700'
      )}
    >
      <span
        className={cn(
          'w-2 h-2 rounded-full transition-colors',
          checked ? 'bg-emerald-500' : 'bg-muted-foreground/40'
        )}
      />
      {label}
    </button>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
      {children}
    </p>
  )
}

function Tag({ label, onRemove }: { label: string; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 bg-muted text-muted-foreground border border-border rounded-md px-2 py-0.5 text-xs font-medium">
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="hover:text-foreground leading-none ml-0.5"
        >
          ×
        </button>
      )}
    </span>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface SegmentacionPanelProps {
  onSegmentChange: (segment: SegmentShape) => void
}

export function SegmentacionPanel({ onSegmentChange }: SegmentacionPanelProps) {
  const [provincias, setProvincias]   = useState<string[]>([])
  const [ciudades, setCiudades]       = useState<string[]>([])
  const [facturacion, setFacturacion] = useState<string[]>([])
  const [horario, setHorario]         = useState<string[]>([])
  const [radioKm, setRadioKm]         = useState(0)
  const [radioActive, setRadioActive] = useState(false)

  const ciudadesDisponibles = useMemo(() => {
    if (provincias.length === 0) return []
    return provincias.flatMap((p) => PROVINCIAS_CIUDADES[p] ?? []).sort()
  }, [provincias])

  const handleProvinciaToggle = (prov: string) => {
    const newProvs = provincias.includes(prov)
      ? provincias.filter((p) => p !== prov)
      : [...provincias, prov]
    setProvincias(newProvs)
    const validCities = newProvs.flatMap((p) => PROVINCIAS_CIUDADES[p] ?? [])
    setCiudades((prev) => prev.filter((c) => validCities.includes(c)))
  }

  const handleCiudadToggle = (city: string) => {
    setCiudades((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    )
  }

  const handleHorarioToggle = (val: string) => {
    setHorario((prev) =>
      prev.includes(val) ? prev.filter((h) => h !== val) : [...prev, val]
    )
  }

  // Fix: al activar el toggle, inicializar radioKm en 25 si sigue en 0
  const handleRadioToggle = (active: boolean) => {
    setRadioActive(active)
    if (active && radioKm === 0) setRadioKm(25)
  }

  const totalFiltros =
    provincias.length + ciudades.length + facturacion.length +
    horario.length + (radioActive ? 1 : 0)

  const handleReset = () => {
    setProvincias([])
    setCiudades([])
    setFacturacion([])
    setHorario([])
    setRadioKm(0)
    setRadioActive(false)
    onSegmentChange({ provincias: [], ciudades: [], facturacion: [], horario: [], radioKm: null })
  }

  const handleApply = () => {
    onSegmentChange({
      provincias,
      ciudades,
      facturacion,
      horario,
      radioKm: radioActive ? radioKm : null,
    })
  }

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Segmentación</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {totalFiltros === 0
              ? 'Todas las farmacias'
              : `${totalFiltros} filtro${totalFiltros !== 1 ? 's' : ''} activo${totalFiltros !== 1 ? 's' : ''}`}
          </p>
        </div>
        {totalFiltros > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="border rounded-lg text-muted-foreground text-xs px-2.5 py-1 hover:bg-muted cursor-pointer"
          >
            Limpiar
          </button>
        )}
      </div>

      {/* Provincia */}
      <div>
        <SectionLabel>Provincia</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {Object.keys(PROVINCIAS_CIUDADES).map((prov) => (
            <CheckPill
              key={prov}
              label={prov}
              checked={provincias.includes(prov)}
              onChange={() => handleProvinciaToggle(prov)}
            />
          ))}
        </div>
      </div>

      {/* Ciudad (cascada, solo si hay provincia seleccionada) */}
      {ciudadesDisponibles.length > 0 && (
        <div>
          <SectionLabel>Ciudad</SectionLabel>
          <div className="max-h-40 overflow-y-auto flex flex-wrap gap-1.5 pr-1">
            {ciudadesDisponibles.map((city) => (
              <CheckPill
                key={city}
                label={city}
                checked={ciudades.includes(city)}
                onChange={() => handleCiudadToggle(city)}
              />
            ))}
          </div>
          {ciudades.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {ciudades.map((c) => (
                <Tag key={c} label={c} onRemove={() => handleCiudadToggle(c)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Radio geográfico */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionLabel>Radio geográfico</SectionLabel>
          <Switch checked={radioActive} onCheckedChange={handleRadioToggle} />
        </div>
        {radioActive && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <Slider
                min={5}
                max={200}
                step={5}
                value={[radioKm]}
                onValueChange={([val]) => setRadioKm(val)}
                className="flex-1"
              />
              <span className="text-sm font-semibold text-emerald-700 min-w-[52px] text-right">
                {radioKm} km
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Radio desde el centro de la selección actual
            </p>
          </div>
        )}
      </div>

      {/* Facturación (próximamente) */}
      <div>
        <SectionLabel>
          Facturación{' '}
          <span className="font-normal normal-case tracking-normal text-muted-foreground/60">
            (próximamente)
          </span>
        </SectionLabel>
        <div className="flex gap-2 opacity-40 pointer-events-none select-none">
          {['A — Alto', 'B — Medio', 'C — Bajo'].map((label) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white text-muted-foreground px-3 py-1 text-sm font-medium"
            >
              <span className="w-2 h-2 rounded-full bg-muted-foreground/40" />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Horario especial */}
      <div>
        <SectionLabel>Horario especial</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {HORARIO_OPTIONS.map(({ value, label }) => (
            <CheckPill
              key={value}
              label={label}
              checked={horario.includes(value)}
              onChange={() => handleHorarioToggle(value)}
            />
          ))}
        </div>
      </div>

      {/* Resumen + Aplicar (solo cuando hay filtros activos) */}
      {totalFiltros > 0 && (
        <div className="border border-emerald-200 bg-emerald-50 rounded-xl p-4 space-y-3">
          <p className="text-xs font-semibold text-emerald-700">Segmento activo</p>
          <div className="flex flex-wrap gap-1.5">
            {provincias.map((p) => (
              <Tag key={p} label={`📍 ${p}`} onRemove={() => handleProvinciaToggle(p)} />
            ))}
            {ciudades.map((c) => (
              <Tag key={c} label={c} onRemove={() => handleCiudadToggle(c)} />
            ))}
            {horario.map((h) => {
              const opt = HORARIO_OPTIONS.find((o) => o.value === h)
              return (
                <Tag key={h} label={`🕐 ${opt?.label}`} onRemove={() => handleHorarioToggle(h)} />
              )
            })}
            {radioActive && (
              <Tag label={`📡 ${radioKm} km`} onRemove={() => handleRadioToggle(false)} />
            )}
          </div>
          <Button type="button" className="w-full" onClick={handleApply}>
            Aplicar segmento
          </Button>
        </div>
      )}
    </div>
  )
}
