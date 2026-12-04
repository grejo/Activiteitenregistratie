'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BEENTJES, BEENTJE_LABELS } from '@/lib/beentjes'
import { formatPeriode, formatUren } from '@/lib/utils'

type Aanvraag = {
  id: string
  titel: string
  omschrijving: string | null
  datum: string
  einddatum: string | null
  createdAt: string
  startuur: string
  einduur: string
  aantalUren: number | null
  typeActiviteit: string
  aard: string | null
  locatie: string | null
  weblink: string | null
  organisator: string | null
  organisatorPxl?: string | null
  organisatorExtern?: string | null
  bewijslink: string | null
  status: string
  beentje: string | null
  niveau: number | null
  openVoorMedestudenten?: boolean
  aangemaaktDoor: {
    id: string
    naam: string
    email: string
    opleiding: {
      naam: string
    } | null
  }
  opleiding: {
    naam: string
  } | null
  duurzaamheid: {
    duurzaamheid: {
      naam: string
    }
  }[]
}

const statusLabels: Record<string, string> = {
  in_review: 'In behandeling',
  goedgekeurd: 'Goedgekeurd',
  gepubliceerd: 'Goedgekeurd (gepubliceerd)',
  afgekeurd: 'Afgekeurd',
}

const statusColors: Record<string, string> = {
  in_review: 'bg-yellow-100 text-yellow-800',
  goedgekeurd: 'bg-green-100 text-green-800',
  gepubliceerd: 'bg-green-100 text-green-800',
  afgekeurd: 'bg-red-100 text-red-800',
}

export default function AanvraagDetails({ aanvraag }: { aanvraag: Aanvraag }) {
  const router = useRouter()
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [opmerkingen, setOpmerkingen] = useState('')
  const [beentjeOverride, setBeentjeOverride] = useState(aanvraag.beentje ?? '')
  const [niveauOverride, setNiveauOverride] = useState(aanvraag.niveau?.toString() ?? '')
  // Docent beslist of de aanvraag op het prikbord komt (medestudenten kunnen inschrijven)
  const [opPrikbord, setOpPrikbord] = useState(aanvraag.openVoorMedestudenten ?? false)

  const handleAction = async (action: 'goedkeuren' | 'afkeuren') => {
    setProcessing(true)
    setError(null)

    try {
      const newStatus = action === 'goedkeuren' ? 'goedgekeurd' : 'afgekeurd'

      const response = await fetch(`/api/docent/aanvragen/${aanvraag.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          opmerkingen,
          opPrikbord,
          beentje: beentjeOverride || undefined,
          niveau: niveauOverride ? parseInt(niveauOverride) : undefined,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Er is een fout opgetreden')
      }

      router.push('/docent/aanvragen')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Er is een fout opgetreden')
      setProcessing(false)
    }
  }

  const isProcessed = aanvraag.status !== 'in_review'

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Status Badge */}
        <div className="flex items-center gap-4">
          <span
            className={`px-3 py-1 rounded-full text-sm font-semibold ${
              statusColors[aanvraag.status] || 'bg-gray-100 text-gray-800'
            }`}
          >
            {statusLabels[aanvraag.status] || aanvraag.status}
          </span>
          <span className="text-sm text-gray-500">
            Aangevraagd op {new Date(aanvraag.createdAt).toLocaleDateString('nl-BE', { day: '2-digit', month: '2-digit', year: 'numeric' })}
          </span>
        </div>

        {/* Activity Details */}
        <div className="card">
          <h2 className="font-heading font-bold text-xl text-pxl-black mb-4">
            {aanvraag.titel}
          </h2>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <div className="text-sm text-gray-500">Datum</div>
              <div className="font-medium">
                {formatPeriode(aanvraag.datum, aanvraag.einddatum)}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Tijd</div>
              <div className="font-medium">
                {aanvraag.startuur} - {aanvraag.einduur}
              </div>
            </div>
            {aanvraag.aantalUren !== null && (
              <div>
                <div className="text-sm text-gray-500">Aantal uren</div>
                <div className="font-medium">{formatUren(aanvraag.aantalUren)}u</div>
              </div>
            )}
            <div>
              <div className="text-sm text-gray-500">Type</div>
              <div className="font-medium capitalize">{aanvraag.typeActiviteit}</div>
            </div>
            {aanvraag.aard && (
              <div>
                <div className="text-sm text-gray-500">Aard</div>
                <div className="font-medium capitalize">{aanvraag.aard}</div>
              </div>
            )}
            {aanvraag.locatie && (
              <div>
                <div className="text-sm text-gray-500">Locatie</div>
                <div className="font-medium">{aanvraag.locatie}</div>
              </div>
            )}
            {aanvraag.opleiding && (
              <div>
                <div className="text-sm text-gray-500">Opleiding</div>
                <div className="font-medium">{aanvraag.opleiding.naam}</div>
              </div>
            )}
          </div>

          {/* Beentje & Niveau (door student gekozen) */}
          <div className="border-t pt-4 mt-4">
            <div className="text-sm text-gray-500 mb-2">Beentje &amp; Niveau (door student gekozen)</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="font-medium">
                  {aanvraag.beentje ? BEENTJE_LABELS[aanvraag.beentje] ?? aanvraag.beentje : '—'}
                </div>
              </div>
              <div>
                <div className="font-medium">
                  {aanvraag.niveau ? `Niveau ${aanvraag.niveau}` : '—'}
                </div>
              </div>
            </div>
          </div>

          {aanvraag.omschrijving && (
            <div className="border-t pt-4 mt-4">
              <div className="text-sm text-gray-500 mb-1">Omschrijving</div>
              <p className="text-gray-700 whitespace-pre-wrap">{aanvraag.omschrijving}</p>
            </div>
          )}

          {/* Links */}
          {(aanvraag.weblink || aanvraag.bewijslink) && (
            <div className="border-t pt-4 mt-4">
              <div className="text-sm text-gray-500 mb-2">Links</div>
              <div className="flex flex-wrap gap-2">
                {aanvraag.weblink && (
                  <a
                    href={aanvraag.weblink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 underline text-sm"
                  >
                    Website/Info
                  </a>
                )}
                {aanvraag.bewijslink && (
                  <a
                    href={aanvraag.bewijslink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 underline text-sm"
                  >
                    Bewijs/Documentatie
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Organisator */}
          {(aanvraag.organisator || aanvraag.organisatorPxl || aanvraag.organisatorExtern) && (
            <div className="border-t pt-4 mt-4">
              <div className="text-sm text-gray-500 mb-2">Organisator</div>
              <div className="text-sm">
                {aanvraag.organisator ||
                  [aanvraag.organisatorPxl, aanvraag.organisatorExtern]
                    .filter(Boolean)
                    .join(' / ')}
              </div>
            </div>
          )}

          {/* Duurzaamheid */}
          {aanvraag.duurzaamheid.length > 0 && (
            <div className="border-t pt-4 mt-4">
              <div className="text-sm text-gray-500 mb-2">Duurzaamheidsthema&apos;s</div>
              <div className="flex flex-wrap gap-2">
                {aanvraag.duurzaamheid.map((d, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 bg-green-100 text-green-800 rounded text-sm"
                  >
                    {d.duurzaamheid.naam}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sidebar */}
      <div className="space-y-6">
        {/* Student Info */}
        <div className="card">
          <h3 className="font-heading font-bold text-lg text-pxl-black mb-4">
            Aangevraagd door
          </h3>
          <div className="space-y-2">
            <div className="font-medium text-gray-900">{aanvraag.aangemaaktDoor.naam}</div>
            <div className="text-sm text-gray-500">{aanvraag.aangemaaktDoor.email}</div>
            {aanvraag.aangemaaktDoor.opleiding && (
              <div className="text-sm text-gray-500">
                {aanvraag.aangemaaktDoor.opleiding.naam}
              </div>
            )}
          </div>
        </div>

        {/* Action Panel */}
        {!isProcessed && (
          <div className="card">
            <h3 className="font-heading font-bold text-lg text-pxl-black mb-4">
              Beoordeling
            </h3>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded mb-4 text-sm">
                {error}
              </div>
            )}

            {/* Beentje/Niveau aanpassen */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Beentje aanpassen
                </label>
                <select
                  value={beentjeOverride}
                  onChange={(e) => setBeentjeOverride(e.target.value)}
                  className="input-field w-full text-sm"
                >
                  <option value="">— geen —</option>
                  {BEENTJES.map((b) => (
                    <option key={b} value={b}>{BEENTJE_LABELS[b]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Niveau aanpassen
                </label>
                <select
                  value={niveauOverride}
                  onChange={(e) => setNiveauOverride(e.target.value)}
                  className="input-field w-full text-sm"
                >
                  <option value="">— geen —</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>Niveau {n}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="opmerkingen" className="block text-sm font-medium text-gray-700 mb-1">
                Opmerkingen (optioneel)
              </label>
              <textarea
                id="opmerkingen"
                value={opmerkingen}
                onChange={(e) => setOpmerkingen(e.target.value)}
                rows={3}
                className="input-field w-full"
                placeholder="Eventuele feedback voor de student..."
              />
            </div>

            <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={opPrikbord}
                  onChange={(e) => setOpPrikbord(e.target.checked)}
                  className="mt-0.5 h-4 w-4 text-pxl-gold focus:ring-pxl-gold border-gray-300 rounded"
                />
                <span className="text-sm text-gray-700">
                  <span className="font-medium">Op het prikbord zetten</span>
                  <br />
                  Bij goedkeuring kunnen medestudenten van de opleiding inschrijven.
                </span>
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => handleAction('goedkeuren')}
                disabled={processing}
                className="w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium transition-colors disabled:opacity-50"
              >
                {processing ? 'Bezig...' : 'Goedkeuren'}
              </button>
              <button
                onClick={() => handleAction('afkeuren')}
                disabled={processing}
                className="w-full px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium transition-colors disabled:opacity-50"
              >
                {processing ? 'Bezig...' : 'Afkeuren'}
              </button>
            </div>
          </div>
        )}

        {isProcessed && (
          <div className="card">
            <h3 className="font-heading font-bold text-lg text-pxl-black mb-4">
              Status
            </h3>
            <p className="text-gray-600">
              Deze aanvraag is al {aanvraag.status === 'afgekeurd' ? 'afgekeurd' : 'goedgekeurd'}.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
