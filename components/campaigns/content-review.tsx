'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { CheckCircle2, Send, FileEdit } from 'lucide-react'
import { cn } from '@/lib/utils'

const MOCK_LLM_OUTPUT = {
  idea_contenido:
    'Posicionar a Ibu 400 como el alivio rápido que conviene tener siempre a mano, apalancando el descuento como excusa para stockearse.',
  copies: [
    'Ese dolor que aparece justo cuando menos lo esperás 😩\n\nTené siempre a mano el alivio de rápida acción. Esta semana, Ibu 400 con 20% off.\n\nPasá por tu farmacia y aprovechá 👉',
    'El dolor no avisa. Vos sí podés estar listo 💪\n\nIbu 400, antiinflamatorio de acción rápida, ahora con 20% off.\n\nConsultanos y llevate el tuyo 🛒',
  ],
  ideas_imagen: [
    "Caja de Ibu 400 sobre fondo limpio y claro, con un globo/sticker grande de '20% OFF' arriba a la derecha. Paleta verde y blanca del packaging. Espacio para el logo de la farmacia abajo.",
    "Mockup de la caja apoyada en una mesada de cocina o mesa de luz hogareña, transmitiendo 'tenerlo a mano en casa'. Etiqueta de oferta discreta en una esquina.",
  ],
}

const MOCK_PHARMACY_COUNT = 142

type Variant = 'A' | 'B'

const VARIANTS: { key: Variant; label: string; image: string }[] = [
  { key: 'A', label: 'Variante A', image: '/variante-a.png' },
  { key: 'B', label: 'Variante B', image: '/variante-b.png' },
]

export function ContentReview() {
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null)
  const [editedCopy, setEditedCopy] = useState<Record<Variant, string>>({
    A: MOCK_LLM_OUTPUT.copies[0],
    B: MOCK_LLM_OUTPUT.copies[1],
  })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sent, setSent] = useState(false)

  const handleConfirmSend = () => {
    if (!selectedVariant) return
    console.log('ENVIADO A FARMACIAS', {
      variante: selectedVariant,
      copy: editedCopy[selectedVariant],
    })
    setSent(true)
    setConfirmOpen(false)
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
        <CheckCircle2 className="h-16 w-16 text-green-500" />
        <h2 className="text-2xl font-bold">Contenido enviado ✓</h2>
        <p className="text-muted-foreground">
          Variante {selectedVariant} enviada a{' '}
          <span className="font-semibold text-foreground">{MOCK_PHARMACY_COUNT}</span> farmacias.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Idea de contenido */}
      <div className="rounded-lg border bg-muted/40 px-5 py-4 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Propuesta de contenido
        </p>
        <p className="text-base leading-relaxed">{MOCK_LLM_OUTPUT.idea_contenido}</p>
      </div>

      {/* Variante cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {VARIANTS.map((variant, i) => {
          const isSelected = selectedVariant === variant.key
          const copy = MOCK_LLM_OUTPUT.copies[i]
          const ideaImagen = MOCK_LLM_OUTPUT.ideas_imagen[i]

          return (
            <button
              key={variant.key}
              type="button"
              onClick={() => setSelectedVariant(variant.key)}
              className="text-left w-full focus:outline-none"
            >
              <Card
                className={cn(
                  'overflow-hidden transition-all h-full',
                  isSelected
                    ? 'ring-2 ring-primary border-primary shadow-md'
                    : 'hover:border-muted-foreground/40 cursor-pointer'
                )}
              >
                {/* Card header */}
                <div className="flex items-center justify-between px-4 pt-4 pb-2">
                  <Badge variant={isSelected ? 'default' : 'secondary'}>{variant.label}</Badge>
                  {isSelected && <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />}
                </div>

                <CardContent className="space-y-4 pt-2">
                  {/* Imagen real */}
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-muted">
                    <Image
                      src={variant.image}
                      alt={`Vista previa ${variant.label}`}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  </div>

                  {/* Copy: editable si está seleccionada, read-only si no */}
                  <div onClick={(e) => e.stopPropagation()}>
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      Copy{isSelected ? ' (editable)' : ''}
                    </p>
                    {isSelected ? (
                      <Textarea
                        value={editedCopy[variant.key]}
                        onChange={(e) =>
                          setEditedCopy((prev) => ({ ...prev, [variant.key]: e.target.value }))
                        }
                        rows={6}
                        className="text-sm resize-none"
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground whitespace-pre-line">{copy}</p>
                    )}
                  </div>

                  {/* Sugerencia visual */}
                  <div className="rounded-md bg-muted/60 px-3 py-2 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Sugerencia visual
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{ideaImagen}</p>
                  </div>
                </CardContent>
              </Card>
            </button>
          )
        })}
      </div>

      {/* Acciones */}
      <div className="flex items-center justify-between pt-2 border-t">
        <Button
          variant="outline"
          onClick={() => {
            console.log('[Guardar borrador]', {
              variante: selectedVariant,
              copy: selectedVariant ? editedCopy[selectedVariant] : null,
            })
          }}
        >
          <FileEdit className="h-4 w-4 mr-2" />
          Guardar borrador
        </Button>

        <Button size="lg" disabled={!selectedVariant} onClick={() => setConfirmOpen(true)}>
          <Send className="h-4 w-4 mr-2" />
          Enviar a farmacias
        </Button>
      </div>

      {/* Diálogo de confirmación */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmás el envío?</AlertDialogTitle>
            <AlertDialogDescription>
              Vas a enviar la{' '}
              <span className="font-semibold text-foreground">Variante {selectedVariant}</span> a{' '}
              <span className="font-semibold text-foreground">{MOCK_PHARMACY_COUNT} farmacias</span>.
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmSend}>Confirmar envío</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
