import Link from 'next/link'
import {client} from '../../../sanity/lib/client'
import PetPhoto from './PetPhoto'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Mascotas de la comunidad | SuperHarOld',
  description: 'Conoce a las mascotas reales de nuestra comunidad de Fallout 76.',
}

const PAGE_SIZE = 4
const BASE_PATH = '/fallout-76/mascotas-comunidad'

type Pet = {
  _id: string
  petName: string
  ownerNick: string
  species: string
  age?: string
  story?: string
  inMemory?: boolean
  imageUrl: string
}

type PageProps = {
  searchParams: Promise<{
    pagina?: string | string[]
  }>
}

const speciesNames: Record<string, string> = {
  dog: 'Perro',
  cat: 'Gato',
  rabbit: 'Conejo',
  bird: 'Ave',
  rodent: 'Roedor',
  reptile: 'Reptil',
  other: 'Otra mascota',
}

const petFilter = `
  *[
    _type == "communityPet" &&
    status == "approved" &&
    consent == true &&
    defined(image.asset->url) &&
    !(_id in path("drafts.**"))
  ]
`

function PetCard({pet}: {pet: Pet}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 transition-colors hover:border-amber-500/50">

      <PetPhoto
        imageUrl={pet.imageUrl}
        petName={pet.petName}
      />

      <div className="space-y-1 p-3">

        <h3 className="text-2xl font-bold text-amber-400">
          {pet.petName}
        </h3>

        <p className="text-sm text-zinc-400">
          {speciesNames[pet.species] || 'Mascota'}
          {pet.age ? ` · ${pet.age}` : ''}
        </p>

        <p className="text-sm text-zinc-300">
          Compartido por: {pet.ownerNick}
        </p>

        {pet.story && (
          <p className="whitespace-pre-wrap break-words leading-relaxed text-zinc-300">
            {pet.story}
          </p>
        )}

      </div>
    </article>
  )
}

export default async function MascotasComunidadPage({
  searchParams,
}: PageProps) {
  const params = await searchParams

  const requested = typeof params.pagina === 'string'
    ? Number(params.pagina)
    : 1

  const requestedPage =
    Number.isSafeInteger(requested) && requested > 0
      ? requested
      : 1

  let pets: Pet[] = []
  let total = 0
  let totalPages = 1
  let currentPage = 1
  let loadError = false

  const petsClient = client.withConfig({
    perspective: 'published',
    dataset:
      process.env.NODE_ENV === 'development' &&
      process.env.VERCEL !== '1' &&
      process.env.SANITY_PETS_DATASET === 'mascotas-test'
        ? 'mascotas-test'
        : 'production',
  })

  try {
    total = await petsClient.fetch<number>(
      `count(${petFilter})`
    )

    totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
    currentPage = Math.min(requestedPage, totalPages)

    const start = (currentPage - 1) * PAGE_SIZE
    const end = start + PAGE_SIZE

    const query = `
      ${petFilter}
      | order(submittedAt desc, _id asc)
      [${start}...${end}] {
        _id,
        petName,
        ownerNick,
        species,
        age,
        story,
        inMemory,
        "imageUrl": image.asset->url
      }
    `

    pets = await petsClient.fetch<Pet[]>(query)

  } catch (error) {
    console.error('Error al consultar mascotas:', error)
    loadError = true
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 text-zinc-100 md:px-8">

      <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-zinc-900 via-zinc-900 to-amber-950 px-5 py-5 text-center md:px-8 md:py-7">

        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-400">
          Comunidad SuperHarOld
        </p>

        <h1 className="text-2xl font-black md:text-4xl">
          Mascotas de la comunidad
        </h1>

        <h2 className="mt-1 text-base font-semibold text-amber-400 md:text-lg">
          Las verdaderas mascotas del Yermo
        </h2>

        <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-zinc-300">
          Conoce a nuestros auténticos compañeros de aventuras,
          aquellos que nos acompañan más allá de Fallout 76.
          Comparte tu mascota y forma parte de nuestro próximo
          vídeo especial de la comunidad.
        </p>

        <p className="mt-2 text-xs text-zinc-400">
          No es un concurso: todas las mascotas son bienvenidas.
        </p>

        <Link
          href={`${BASE_PATH}/participar`}
          className="mt-4 inline-block rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-amber-300"
        >
          Presenta a tu mascota
        </Link>

      </section>

      <section id="galeria" className="scroll-mt-24 py-7">

        <div className="mb-5">

          <h2 className="text-2xl font-bold md:text-3xl">
            Nuestros compañeros
          </h2>

          {!loadError && (
            <p className="mt-2 text-sm font-semibold text-amber-400">
              {total === 1
                ? '1 mascota en nuestra comunidad'
                : `${total} mascotas en nuestra comunidad`}
            </p>
          )}

        </div>

        {loadError ? (
          <p className="rounded-xl border border-zinc-700 p-6 text-zinc-300">
            No se ha podido cargar la galería.
          </p>
        ) : pets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-700 p-10 text-center">

            <h3 className="text-xl font-bold">
              Muy pronto conoceremos a nuestras mascotas
            </h3>

            <p className="mt-3 text-zinc-400">
              Estamos preparando este espacio para toda la comunidad.
            </p>

          </div>
        ) : (
          <div className="grid items-start gap-4 md:grid-cols-2">
            {pets.map(pet => (
              <PetCard key={pet._id} pet={pet} />
            ))}
          </div>
        )}

        {!loadError && totalPages > 1 && (
          <nav
            aria-label="Paginación de mascotas"
            className="mt-10 flex flex-wrap items-center justify-center gap-3"
          >

            {currentPage > 1 && (
              <Link
                href={`${BASE_PATH}?pagina=${currentPage - 1}#galeria`}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm hover:border-amber-400"
              >
                Anterior
              </Link>
            )}

            <span className="rounded-lg bg-amber-400/10 px-4 py-2 text-sm font-semibold text-amber-400">
              Página {currentPage} de {totalPages}
            </span>

            {currentPage < totalPages && (
              <Link
                href={`${BASE_PATH}?pagina=${currentPage + 1}#galeria`}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm hover:border-amber-400"
              >
                Siguiente
              </Link>
            )}

          </nav>
        )}

      </section>

    </main>
  )
}