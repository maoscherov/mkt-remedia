'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Campaign, CampaignType } from '@/lib/types'
import { CAMPAIGN_TYPE_LABELS } from '@/lib/types'
import { SegmentacionPanel, type SegmentShape } from '@/components/campaigns/segmentacion-panel'
import { mockProducts } from '@/lib/mock-data'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Loader2, Package, Building2, Info, CheckCircle, AlertTriangle, BarChart2 } from 'lucide-react'
import { CampaignAnalysis } from '@/components/campaigns/campaign-analysis'

const campaignFormSchema = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  description: z.string().min(10, 'La descripción debe tener al menos 10 caracteres'),
  type: z.enum(['lanzamiento', 'promocion', 'recordacion', 'liquidacion', 'fecha_especial']),
  startDate: z.string().min(1, 'La fecha de inicio es requerida'),
  endDate: z.string().min(1, 'La fecha de fin es requerida'),
  products: z.array(z.string()),
  detalle_promo: z.string().optional(),
  ocasion: z.string().optional(),
})

type CampaignFormData = z.infer<typeof campaignFormSchema>

// ---- LLM payload builder ----
// TODO (fase generación real): esta función va a recibir un parámetro `segmento`
// ('refuerzo' | 'activacion') y se va a llamar 2 veces — una por segmento —
// para que el LLM genere copies diferenciados. El segmento se deriva en el paso
// Análisis y no viaja por el form. No dar por cerrada esta firma.
interface LLMPayload {
  tipo: string
  variante: 'producto' | 'laboratorio' | null
  nombre: string
  descripcion: string
  detalle_promo: string  // valor si objetivo = promocion|liquidacion, sino ""
  ocasion: string        // valor si objetivo = fecha_especial, sino ""
}

function buildUserMessage(data: CampaignFormData): LLMPayload {
  const products = mockProducts.filter((p) => data.products.includes(p.id))
  const labs = [...new Set(products.map((p) => p.laboratory))]

  const variante: 'producto' | 'laboratorio' | null =
    products.length === 0 ? null
    : products.length === 1 ? 'producto'
    : labs.length === 1 ? 'laboratorio'
    : null // labs mixtos — la validación del form bloquea el submit antes de llegar acá

  return {
    tipo: CAMPAIGN_TYPE_LABELS[data.type as CampaignType],
    variante,
    nombre: products.map((p) => p.name).join(', '),
    descripcion: products.map((p) => p.description).join(' / '),
    detalle_promo: (data.type === 'promocion' || data.type === 'liquidacion')
      ? (data.detalle_promo ?? '')
      : '',
    ocasion: data.type === 'fecha_especial'
      ? (data.ocasion ?? '')
      : '',
  }
}
// ---- end LLM payload builder ----

interface CampaignFormProps {
  campaign?: Campaign
  mode: 'create' | 'edit'
}

export function CampaignForm({ campaign, mode }: CampaignFormProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('info')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [segment, setSegment] = useState<SegmentShape>({
    provincias: [], ciudades: [], facturacion: [], horario: [], radioKm: null,
  })

  const form = useForm<CampaignFormData>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: {
      name: campaign?.name || '',
      description: campaign?.description || '',
      type: (campaign?.type as CampaignFormData['type']) || 'lanzamiento',
      startDate: campaign?.startDate || '',
      endDate: campaign?.endDate || '',
      products: campaign?.products || [],
      detalle_promo: '',
      ocasion: '',
    },
  })

  const selectedProducts = form.watch('products')
  const watchedType = form.watch('type')

  // Derive variante from current product selection
  const selectedProductObjects = mockProducts.filter((p) => selectedProducts.includes(p.id))
  const selectedLabs = [...new Set(selectedProductObjects.map((p) => p.laboratory))]
  const varianteDerived =
    selectedProductObjects.length === 0 ? null
    : selectedProductObjects.length === 1 ? 'producto'
    : selectedLabs.length === 1 ? 'laboratorio'
    : 'mixto'

  const onSubmit = async (data: CampaignFormData) => {
    if (varianteDerived === 'mixto') return

    setIsSubmitting(true)

    const llmPayload = buildUserMessage(data)
    console.log('[LLM payload]', llmPayload)

    await new Promise((resolve) => setTimeout(resolve, 1000))

    toast.success(
      mode === 'create'
        ? 'Campaña creada exitosamente'
        : 'Campaña actualizada exitosamente'
    )
    router.push('/campanas/nueva/revision')
  }

  const tabs = [
    { id: 'info', label: 'Información', icon: Info },
    { id: 'products', label: 'Productos', icon: Package },
    { id: 'segmentation', label: 'Segmentación', icon: Building2 },
    { id: 'analysis', label: 'Análisis', icon: BarChart2 },
    { id: 'review', label: 'Revisión', icon: CheckCircle },
  ]

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2">
                <tab.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Tab 1: Información */}
          <TabsContent value="info" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Información Básica</CardTitle>
                <CardDescription>
                  Define el nombre, descripción y fechas de la campaña
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre de la Campaña</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Promoción Invierno 2026" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe el objetivo y detalles de la campaña..."
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Uso interno. El LLM utiliza la descripción de cada producto seleccionado, no este campo.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Campaña</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona el tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(CAMPAIGN_TYPE_LABELS).map(([key, label]) => (
                            <SelectItem key={key} value={key}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {(watchedType === 'promocion' || watchedType === 'liquidacion') && (
                  <FormField
                    control={form.control}
                    name="detalle_promo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Detalle de la oferta</FormLabel>
                        <FormControl>
                          <Input placeholder='Ej: 20% off, 2x1' {...field} />
                        </FormControl>
                        <FormDescription>
                          Se enviará al LLM para que mencione la oferta en el copy de Instagram.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {watchedType === 'fecha_especial' && (
                  <FormField
                    control={form.control}
                    name="ocasion"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>¿Qué fecha?</FormLabel>
                        <FormControl>
                          <Input placeholder='Ej: "Día de la Madre", "Navidad", "Día del Farmacéutico"' {...field} />
                        </FormControl>
                        <FormDescription>
                          Se enviará al LLM para contextualizar el copy con la ocasión.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fecha de Inicio</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fecha de Fin</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="button" onClick={() => setActiveTab('products')}>
                Siguiente: Productos
              </Button>
            </div>
          </TabsContent>

          {/* Tab 2: Productos */}
          <TabsContent value="products" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Selección de Productos</CardTitle>
                <CardDescription>
                  Selecciona los productos que incluirás en la campaña
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="products"
                  render={() => (
                    <FormItem>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {mockProducts.map((product) => (
                          <FormField
                            key={product.id}
                            control={form.control}
                            name="products"
                            render={({ field }) => {
                              const isChecked = field.value?.includes(product.id)
                              return (
                                <FormItem
                                  key={product.id}
                                  className="flex flex-col space-y-0 rounded-lg border p-4 hover:bg-muted/50 transition-colors"
                                >
                                  <div className="flex items-start space-x-3">
                                    <FormControl>
                                      <Checkbox
                                        checked={isChecked}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...field.value, product.id])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== product.id
                                                )
                                              )
                                        }}
                                      />
                                    </FormControl>
                                    <div className="space-y-1 leading-none">
                                      <FormLabel className="text-sm font-medium cursor-pointer">
                                        {product.name}
                                      </FormLabel>
                                      <FormDescription className="text-xs">
                                        {product.laboratory} · {product.sku}
                                      </FormDescription>
                                    </div>
                                  </div>
                                  {isChecked && (
                                    <p className="mt-2 text-xs text-muted-foreground border-t pt-2 leading-relaxed">
                                      {product.description}
                                    </p>
                                  )}
                                </FormItem>
                              )
                            }}
                          />
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedProducts.length > 0 && (
                  <div className="mt-4 pt-4 border-t space-y-2">
                    <p className="text-sm text-muted-foreground">
                      {selectedProducts.length} producto(s) seleccionado(s)
                    </p>
                    {varianteDerived === 'mixto' ? (
                      <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>
                          Los productos pertenecen a distintos laboratorios ({selectedLabs.join(', ')}). Para generar copy deben ser todos del mismo laboratorio.
                        </span>
                      </div>
                    ) : (
                      <p className="text-sm">
                        <span className="text-muted-foreground">Variante LLM: </span>
                        <Badge variant="secondary">{varianteDerived}</Badge>
                        {varianteDerived === 'laboratorio' && (
                          <span className="text-muted-foreground ml-2">({selectedLabs[0]})</span>
                        )}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setActiveTab('info')}>
                Anterior
              </Button>
              <Button type="button" onClick={() => setActiveTab('segmentation')}>
                Siguiente: Segmentación
              </Button>
            </div>
          </TabsContent>

          {/* Tab 3: Segmentación */}
          <TabsContent value="segmentation" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Segmentación de Farmacias</CardTitle>
                <CardDescription>
                  Define qué farmacias recibirán esta campaña. Seleccioná los filtros y hacé clic en Aplicar para actualizar el análisis.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SegmentacionPanel onSegmentChange={setSegment} />
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setActiveTab('products')}>
                Anterior
              </Button>
              <Button type="button" onClick={() => setActiveTab('analysis')}>
                Siguiente: Análisis
              </Button>
            </div>
          </TabsContent>

          {/* Tab 4: Análisis */}
          <TabsContent value="analysis" className="mt-6">
            <CampaignAnalysis
              selectedProducts={selectedProductObjects}
              type={watchedType}
              detallePromo={form.watch('detalle_promo')}
              contexto={form.watch('ocasion')}
              segment={segment}
              onBack={() => setActiveTab('segmentation')}
              onNext={() => setActiveTab('review')}
            />
          </TabsContent>

          {/* Tab 5: Revisión */}
          <TabsContent value="review" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Revisión de la Campaña</CardTitle>
                <CardDescription>
                  Verifica los datos antes de {mode === 'create' ? 'crear' : 'guardar'} la campaña
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Nombre</h4>
                    <p className="mt-1">{form.watch('name') || '-'}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Tipo</h4>
                    <p className="mt-1">
                      {CAMPAIGN_TYPE_LABELS[form.watch('type') as CampaignType] || '-'}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Fecha de Inicio</h4>
                    <p className="mt-1">{form.watch('startDate') || '-'}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground">Fecha de Fin</h4>
                    <p className="mt-1">{form.watch('endDate') || '-'}</p>
                  </div>
                  {(watchedType === 'promocion' || watchedType === 'liquidacion') && form.watch('detalle_promo') && (
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Detalle de oferta</h4>
                      <p className="mt-1">{form.watch('detalle_promo')}</p>
                    </div>
                  )}
                  {watchedType === 'fecha_especial' && form.watch('ocasion') && (
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Fecha / ocasión</h4>
                      <p className="mt-1">{form.watch('ocasion')}</p>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Descripción (uso interno)</h4>
                  <p className="mt-1">{form.watch('description') || '-'}</p>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-2">
                    Productos ({selectedProducts.length})
                    {varianteDerived && varianteDerived !== 'mixto' && (
                      <Badge variant="secondary" className="ml-2">{varianteDerived}</Badge>
                    )}
                  </h4>
                  {selectedProducts.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {selectedProducts.map((productId) => {
                        const product = mockProducts.find((p) => p.id === productId)
                        return product ? (
                          <Badge key={productId} variant="secondary">
                            {product.name}
                          </Badge>
                        ) : null
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Sin productos seleccionados</p>
                  )}
                  {varianteDerived === 'mixto' && (
                    <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive mt-2">
                      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                      <span>Productos de distintos laboratorios. Corregí la selección antes de continuar.</span>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-2">
                    Segmentación
                  </h4>
                  <div className="space-y-1.5">
                    <div>
                      <span className="text-sm">Provincias: </span>
                      {segment.provincias.length > 0 ? (
                        <span className="text-sm">{segment.provincias.join(', ')}</span>
                      ) : (
                        <span className="text-sm text-muted-foreground">Todas</span>
                      )}
                    </div>
                    {segment.ciudades.length > 0 && (
                      <div>
                        <span className="text-sm">Ciudades: </span>
                        <span className="text-sm">{segment.ciudades.join(', ')}</span>
                      </div>
                    )}
                    {segment.radioKm !== null && (
                      <div>
                        <span className="text-sm">Radio: </span>
                        <span className="text-sm">{segment.radioKm} km</span>
                      </div>
                    )}
                    {segment.horario.length > 0 && (
                      <div>
                        <span className="text-sm">Horario: </span>
                        <span className="text-sm">{segment.horario.join(', ')}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-sm text-muted-foreground">Facturación: próximamente</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveTab('analysis')}
              >
                Anterior
              </Button>
              <Button type="submit" disabled={isSubmitting || varianteDerived === 'mixto'}>
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {mode === 'create' ? 'Crear Campaña' : 'Guardar Cambios'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  )
}
