import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import { ContentReview } from '@/components/campaigns/content-review'

export default function RevisionContenidoPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/campanas/nueva">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Revisión de Contenido</h1>
          <p className="text-muted-foreground">
            Elegí la variante que mejor se adapte y enviala a las farmacias.
          </p>
        </div>
      </div>

      <ContentReview />
    </div>
  )
}
