'use client'

import type { Product } from '@/lib/types'
import type { SegmentShape } from '@/components/campaigns/segmentacion-panel'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Lightbulb, ChevronRight } from 'lucide-react'

// ---- Red de farmacias (datos reales) -----------------------------------------
// 658 farmacias en red, distribuidas en 4 provincias.
const PHARMACY_NETWORK: Record<string, number> = {
  'Santa Fe':     567,
  'Buenos Aires':  55,
  'Entre Ríos':    35,
  'Córdoba':        1,
}
// Red total: 658 farmacias

// NOTA: "venden el producto" y el corte refuerzo/activación son proyecciones mock.
// El dataset real NO incluye datos de ventas por farmacia. Reemplazar cuando
// esté disponible en el ERP (v2).
const SALE_RATE = 0.89

// ~42 % de quienes venden el producto lo hacen por encima del promedio de la red.
const REFUERZO_RATIO = 0.424

// ---- Helpers -----------------------------------------------------------------

function fmt(n: number): string {
  return n.toLocaleString('es-AR')
}

function pct(n: number, total: number): string {
  if (total === 0) return '0%'
  return `${Math.round((n / total) * 100)}%`
}

// ---- Analytics ---------------------------------------------------------------

interface ProvinceRow {
  province: string
  total: number
}

interface Analytics {
  total: number
  vendenProducto: number
  excluidas: number
  refuerzo: number
  activacion: number
  displayProvinces: ProvinceRow[]
  maxTotal: number
  showingTop8: boolean
}

function computeAnalytics(provincias: string[]): Analytics {
  const activeProvinces = provincias.length === 0 ? Object.keys(PHARMACY_NETWORK) : provincias

  let total = 0
  const rows: ProvinceRow[] = []

  for (const province of activeProvinces) {
    const count = PHARMACY_NETWORK[province]
    if (count === undefined) continue
    rows.push({ province, total: count })
    total += count
  }

  rows.sort((a, b) => b.total - a.total)

  const vendenProducto = Math.round(total * SALE_RATE)
  const excluidas = total - vendenProducto
  const refuerzo = Math.round(vendenProducto * REFUERZO_RATIO)
  const activacion = vendenProducto - refuerzo

  const showingTop8 = provincias.length === 0
  const displayProvinces = showingTop8 ? rows.slice(0, 8) : rows
  const maxTotal = displayProvinces[0]?.total ?? 1

  return { total, vendenProducto, excluidas, refuerzo, activacion, displayProvinces, maxTotal, showingTop8 }
}

// ---- Title -------------------------------------------------------------------

function buildTitle(products: Product[], type: string, detallePromo?: string, contexto?: string): string {
  const name =
    products.length === 0 ? 'Campaña'
    : products.length === 1 ? products[0].name
    : `${products[0].name} +${products.length - 1}`

  if ((type === 'promocion' || type === 'liquidacion') && detallePromo) return `${name} — ${detallePromo.toUpperCase()}`
  if (type === 'fecha_especial' && contexto) return `${name} — ${contexto}`
  return name
}

const TYPE_BADGE: Record<string, string> = {
  lanzamiento:   'Lanzamiento',
  promocion:     'Acción comercial',
  recordacion:   'Recordación de marca',
  liquidacion:   'Liquidación',
  fecha_especial:'Fecha especial',
}

// ---- Component ---------------------------------------------------------------

interface CampaignAnalysisProps {
  selectedProducts: Product[]
  type: string
  detallePromo?: string
  contexto?: string
  segment: SegmentShape
  onBack: () => void
  onNext: () => void
}

export function CampaignAnalysis({
  selectedProducts,
  type,
  detallePromo,
  contexto,
  segment,
  onBack,
  onNext,
}: CampaignAnalysisProps) {
  const {
    total, vendenProducto, excluidas, refuerzo, activacion,
    displayProvinces, maxTotal, showingTop8,
  } = computeAnalytics(segment.provincias)

  const title = buildTitle(selectedProducts, type, detallePromo, contexto)
  const badgeLabel = TYPE_BADGE[type] ?? 'Campaña'
  const activacionPct = Math.round((activacion / (vendenProducto || 1)) * 100)

  const insightText =
    activacionPct > 60
      ? `El ${activacionPct}% del segmento está por debajo de la media de ventas. Hay alto potencial de activación: priorizá mensajes orientados a posicionar el producto como elección habitual.`
      : `El segmento de Refuerzo concentra casi la mitad de las farmacias que reciben la acción. Apalancá el volumen existente con mensajes que capitalicen la base que ya vende bien.`

  return (
    <div className="space-y-5">
      {/* Header */}
      <Card>
        <CardContent className="pt-5 pb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full">
              {badgeLabel}
            </span>
          </div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Análisis previo al despliegue ·{' '}
            {segment.provincias.length === 0
              ? 'todas las provincias'
              : `${segment.provincias.length} provincia${segment.provincias.length !== 1 ? 's' : ''}`}
            {segment.ciudades.length > 0 && ` · ${segment.ciudades.length} ciudad${segment.ciudades.length !== 1 ? 'es' : ''}`}
            {' '}· facturación: próximamente
          </p>
        </CardContent>
      </Card>

      {/* Funnel: total → venden → refuerzo / activación */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Embudo de despliegue
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            {/* Paso 1 */}
            <div className="flex-1 rounded-lg border bg-muted/30 px-4 py-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Total seleccionadas</p>
              <p className="text-2xl font-semibold">{fmt(total)}</p>
              <p className="text-xs text-muted-foreground mt-0.5">farmacias en red</p>
            </div>

            <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0 self-center rotate-90 sm:rotate-0" />

            {/* Paso 2 */}
            <div className="flex-1 rounded-lg border border-emerald-200 bg-emerald-50/50 px-4 py-3 text-center">
              <p className="text-xs text-emerald-700 mb-1">Venden el producto</p>
              <p className="text-2xl font-semibold text-emerald-800">{fmt(vendenProducto)}</p>
              <p className="text-xs text-emerald-600 mt-0.5">
                {pct(vendenProducto, total)} del total · {fmt(excluidas)} excluidas
              </p>
            </div>

            <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0 self-center rotate-90 sm:rotate-0" />

            {/* Paso 3 */}
            <div className="flex-1 rounded-lg border px-4 py-3">
              <p className="text-xs text-muted-foreground mb-2 text-center">Recibirán acción</p>
              <div className="flex gap-3">
                <div className="flex-1 text-center">
                  <span className="text-xs font-medium bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full">
                    Refuerzo
                  </span>
                  <p className="text-xl font-semibold text-emerald-700 mt-1">{fmt(refuerzo)}</p>
                  <p className="text-xs text-muted-foreground">{pct(refuerzo, vendenProducto)}</p>
                </div>
                <div className="w-px bg-border self-stretch" />
                <div className="flex-1 text-center">
                  <span className="text-xs font-medium bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full">
                    Activación
                  </span>
                  <p className="text-xl font-semibold text-amber-700 mt-1">{fmt(activacion)}</p>
                  <p className="text-xs text-muted-foreground">{pct(activacion, vendenProducto)}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Segmentos */}
      <div className="grid grid-cols-2 gap-4">
        {/* Refuerzo */}
        <div className="border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium">Por encima de la media</p>
            <span className="text-xs font-medium bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full">
              Refuerzo
            </span>
          </div>
          <p className="text-3xl font-semibold text-emerald-700">{fmt(refuerzo)}</p>
          <p className="text-xs text-muted-foreground mt-1 mb-3">
            de las farmacias que seleccionaste · venden por encima del promedio de red
          </p>
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
              Mensaje sugerido
            </p>
            {/* En producción: el LLM genera este texto con segmento + producto + detalle_promo */}
            <p className="text-sm leading-relaxed">
              Tu {selectedProducts[0]?.name ?? 'producto'} ya te funciona. Este mes aprovechá la
              oportunidad para aumentar volumen y fidelizar a quienes ya te eligen.
            </p>
          </div>
        </div>

        {/* Activación */}
        <div className="border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium">Por debajo de la media</p>
            <span className="text-xs font-medium bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full">
              Activación
            </span>
          </div>
          <p className="text-3xl font-semibold text-amber-700">{fmt(activacion)}</p>
          <p className="text-xs text-muted-foreground mt-1 mb-3">
            de las farmacias que seleccionaste · oportunidad de crecimiento
          </p>
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
              Mensaje sugerido
            </p>
            {/* En producción: el LLM genera este texto con segmento + producto + detalle_promo */}
            <p className="text-sm leading-relaxed">
              {selectedProducts[0]?.name ?? 'El producto'} es uno de los más buscados. Tenés la
              oportunidad perfecta para posicionarte como referente en tu zona.
            </p>
          </div>
        </div>
      </div>

      {/* Distribución por provincia */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {showingTop8
              ? `Todas las provincias — red total: ${fmt(total)} farmacias`
              : `${segment.provincias.length} provincia${segment.provincias.length !== 1 ? 's' : ''} seleccionada${segment.provincias.length !== 1 ? 's' : ''} · ${fmt(total)} farmacias`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2.5">
            {displayProvinces.map((row) => (
              <div key={row.province} className="flex items-center gap-3">
                <span className="text-sm w-44 shrink-0">{row.province}</span>
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.round((row.total / maxTotal) * 100)}%` }}
                  />
                </div>
                <span className="text-sm text-muted-foreground w-24 text-right shrink-0">
                  {fmt(row.total)} farm.
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Insight */}
      <div className="border rounded-xl p-4 flex gap-3">
        <Lightbulb className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
        <p className="text-sm text-muted-foreground leading-relaxed">
          <span className="font-medium text-foreground">Insight: </span>
          {insightText}
        </p>
      </div>

      {/* Navegación */}
      <div className="flex justify-between">
        <Button type="button" variant="outline" onClick={onBack}>
          Anterior
        </Button>
        <Button type="button" onClick={onNext}>
          Siguiente: Revisión
        </Button>
      </div>
    </div>
  )
}
