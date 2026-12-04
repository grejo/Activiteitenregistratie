import { NextResponse } from 'next/server'
import { auth, getBeheerdeOpleidingIds, opleidingScopeFilter } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user || (session.user.role !== 'docent' && session.user.role !== 'admin' && session.user.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Toegang: de docent maakte de activiteit zelf aan, of het is een studentactiviteit
    // (bv. door de docent op het prikbord gezet) binnen de opleiding(en) van de docent.
    const opleidingIds = await getBeheerdeOpleidingIds(session.user.id)
    const inschrijving = await prisma.inschrijving.findFirst({
      where: {
        id,
        activiteit: {
          OR: [
            { aangemaaktDoorId: session.user.id },
            { typeAanvraag: 'student', opleidingId: opleidingScopeFilter(opleidingIds) },
          ],
        },
      },
    })

    if (!inschrijving) {
      return NextResponse.json(
        { error: 'Inschrijving niet gevonden of geen toegang' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { effectieveDeelname, noShow, noShowOpmerking } = body

    // No-show impliceert dat de student niet effectief heeft deelgenomen.
    const effectief = noShow === true
      ? false
      : effectieveDeelname ?? inschrijving.effectieveDeelname

    const updatedInschrijving = await prisma.inschrijving.update({
      where: { id },
      data: {
        effectieveDeelname: effectief,
        noShow: noShow ?? inschrijving.noShow,
        noShowOpmerking:
          noShow === false
            ? null
            : noShowOpmerking !== undefined
              ? noShowOpmerking
              : inschrijving.noShowOpmerking,
      },
    })

    return NextResponse.json({
      success: true,
      inschrijving: updatedInschrijving,
    })
  } catch (error) {
    console.error('Error updating inschrijving:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden' },
      { status: 500 }
    )
  }
}
