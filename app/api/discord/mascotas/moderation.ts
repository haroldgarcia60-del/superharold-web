import sharp from 'sharp'

import {getPetsEnvironment} from '../../mascotas-comunidad/environment'
const SANITY = 'https://pc9qildj.api.sanity.io/v2026-09-03'
const DISCORD = 'https://discord.com/api/v10'
const MAX_IMAGE = 300 * 1024

type Moderation = {
  action: 'approve' | 'reject'
  petId: string
  messageId: string
  interactionId: string
  applicationId: string
  interactionToken: string
}

type Field = {
  name: string
  value: string
  inline?: boolean
}

type DiscordMessage = {
  id: string
  channel_id: string
  author: {id: string}
  timestamp: string
  attachments?: {
    filename: string
    url: string
    size: number
  }[]
  embeds?: {
    title?: string
    fields?: Field[]
    image?: {
      url?: string
      proxy_url?: string
    }
  }[]
}

type StoredDocument = {
  _id: string
  _type: string
  action?: string
  status?: string
}

const speciesNames: Record<string, string> = {
  Perro: 'dog',
  Gato: 'cat',
  Conejo: 'rabbit',
  Ave: 'bird',
  Roedor: 'rodent',
  Reptil: 'reptile',
  'Otra mascota': 'other',
}

async function api<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

async function downloadPhoto(
  message: DiscordMessage,
  petId: string,
  channelId: string
) {
  const filename = `${petId}.webp`

  const attachment = message.attachments?.find(
    item => item.filename === filename
  )

  const image = message.embeds?.[0]?.image

  const candidates = [
    attachment?.url,
    image?.url,
    image?.proxy_url,
  ]

  let url: URL | null = null

  for (const candidate of candidates) {
    if (!candidate) continue

    try {
      const parsed = new URL(candidate)
      const parts = parsed.pathname.split('/')

      if (
        parsed.protocol !== 'https:' ||
        parsed.username ||
        parsed.password ||
        parsed.port ||
        ![
          'cdn.discordapp.com',
          'media.discordapp.net',
        ].includes(parsed.hostname) ||
        parts.length !== 5 ||
        parts[1] !== 'attachments' ||
        parts[2] !== channelId ||
        !/^\d{17,20}$/.test(parts[3]) ||
        parts[4] !== filename
      ) {
        continue
      }

      url = parsed
      break
    } catch {
      continue
    }
  }

  if (!url) {
    throw new Error('Imagen no autorizada')
  }

  const response = await fetch(url, {
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  })

  if (!response.ok || !response.body) {
    throw new Error('Error descargando imagen')
  }

  const reader = response.body.getReader()
  const chunks: Buffer[] = []

  let total = 0

  while (true) {
    const {done, value} = await reader.read()

    if (done) break

    total += value.length

    if (total > MAX_IMAGE) {
      await reader.cancel()
      throw new Error('Imagen demasiado grande')
    }

    chunks.push(Buffer.from(value))
  }

  const buffer = Buffer.concat(chunks)

  const metadata = await sharp(buffer, {
    limitInputPixels: 1200 * 900,
    failOn: 'warning',
  }).metadata()

  if (
    metadata.format !== 'webp' ||
    metadata.width !== 1200 ||
    metadata.height !== 900 ||
    (metadata.pages || 1) !== 1 ||
    metadata.exif ||
    metadata.xmp ||
    metadata.iptc
  ) {
    throw new Error('Imagen no valida')
  }

  await sharp(buffer, {
    limitInputPixels: 1200 * 900,
    failOn: 'warning',
  }).raw().toBuffer()

  return buffer
}

export async function moderatePet(input: Moderation) {
  const botToken = process.env.DISCORD_PETS_BOT_TOKEN
  const sanityToken = process.env.SANITY_PETS_WRITE_TOKEN
  const channelId = process.env.DISCORD_PETS_CHANNEL_ID
  const botId = process.env.DISCORD_PETS_BOT_ID

  // Bloqueo estricto durante el desarrollo.
  const petsEnvironment = getPetsEnvironment()
  const DATASET = petsEnvironment?.dataset ?? 'disabled'

  if (
    !petsEnvironment ||
    !botToken ||
    !sanityToken ||
    !channelId ||
    !botId ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.petId)
  ) {
    console.error('Moderacion: configuracion bloqueada')
    return
  }

  const discordHeaders = {
    Authorization: `Bot ${botToken}`,
    'Content-Type': 'application/json',
    'User-Agent': 'DiscordBot (https://www.superharold.es, 1.0)',
  }

  const sanityHeaders = {
    Authorization: `Bearer ${sanityToken}`,
  }

  const documentId = `communityPet-${input.petId}`
  const decisionId = `communityPetDecision-${input.petId}`

  let stage = 'Identidad'
  let result = ''

  async function getDocument(id: string) {
    const data = await api<{
      documents: StoredDocument[]
      omitted?: {id: string; reason: string}[]
    }>(
      `${SANITY}/data/doc/${DATASET}/${id}`,
      {headers: sanityHeaders}
    )

    const document = data.documents?.find(
      item => item._id === id
    )

    if (document) return document

    if (!data.omitted?.some(
      item => item.id === id &&
        item.reason === 'existence'
    )) {
      throw new Error('Estado de Sanity desconocido')
    }

    return null
  }

  async function mutate(
    mutation: Record<string, unknown>
  ) {
    return api(
      `${SANITY}/data/mutate/${DATASET}?visibility=sync`,
      {
        method: 'POST',
        headers: {
          ...sanityHeaders,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mutations: [mutation],
        }),
      }
    )
  }

  try {
    // Impedir operaciones con claves criptograficas de prueba.
    const application = await api<{
      id: string
      verify_key: string
    }>(
      `${DISCORD}/applications/@me`,
      {headers: discordHeaders}
    )

    if (
      application.id !== input.applicationId ||
      application.verify_key?.toLowerCase() !==
        process.env.DISCORD_PETS_PUBLIC_KEY?.toLowerCase()
    ) {
      throw new Error('Aplicacion no autentica')
    }

    stage = 'Validacion del mensaje'

    const message = await api<DiscordMessage>(
      `${DISCORD}/channels/${channelId}/messages/${input.messageId}`,
      {headers: discordHeaders}
    )

    const embed = message.embeds?.[0]

    if (
      message.id !== input.messageId ||
      message.channel_id !== channelId ||
      message.author?.id !== botId ||
      embed?.title !== 'Nueva mascota pendiente de revisión'
    ) {
      throw new Error('Mensaje no pendiente')
    }

    const fields = Object.fromEntries(
      (embed.fields || []).map(
        field => [field.name, field.value]
      )
    )

    if (
      fields.Referencia !== input.petId ||
      (
        petsEnvironment.mode === 'local'
          ? fields.Participante !== 'TEST'
          : fields.Participante?.toUpperCase() === 'TEST'
      ) ||
      !fields.Mascota ||
      fields.Mascota.length > 60 ||
      !Object.hasOwn(speciesNames, fields.Especie) ||
      !fields.Edad ||
      fields.Edad.length > 30 ||
      !fields['Historia o dedicatoria'] ||
      fields['Historia o dedicatoria'].length > 1000 ||
      fields['Autorización'] !==
        'Confirmada por el participante' ||
      (
        fields['Autorización YouTube'] !== 'Autorizado' &&
        fields['Autorización YouTube'] !== 'No autorizado'
      ) ||
      fields['Versión consentimiento'] !== '2026-12-12-v1' ||
      fields['Entorno'] !== DATASET
    ) {
      throw new Error('Datos no validos')
    }

    stage = 'Comprobar decision'

    const existing = await getDocument(documentId)

    if (
      existing &&
      (
        existing.status !== 'approved' ||
        input.action === 'reject'
      )
    ) {
      throw new Error('Mascota ya registrada')
    }

    // Conservar la primera decision de moderacion.
    await mutate({
      createIfNotExists: {
        _id: decisionId,
        _type: 'communityPetDecision',
        action: input.action,
      },
    })

    const decision = await getDocument(decisionId)

    if (
      decision?._type !== 'communityPetDecision' ||
      decision.action !== input.action
    ) {
      throw new Error('Existe otra decision')
    }

    if (input.action === 'approve') {
      if (!existing) {
        stage = 'Descargar fotografia'

        const buffer = await downloadPhoto(
          message,
          input.petId,
          channelId
        )

        stage = 'Subir fotografia'

        const upload = await api<{
          document: {_id: string}
        }>(
          `${SANITY}/assets/images/${DATASET}?filename=${input.petId}.webp`,
          {
            method: 'POST',
            headers: {
              ...sanityHeaders,
              'Content-Type': 'image/webp',
            },
            body: new Uint8Array(buffer),
          }
        )

        if (!upload.document?._id) {
          throw new Error('Imagen no registrada')
        }

        stage = 'Publicar mascota'

        await mutate({
          createIfNotExists: {
            _id: documentId,
            _type: 'communityPet',
            petName: fields.Mascota,
            ownerNick: fields.Participante,
            species: speciesNames[fields.Especie],
            age: fields.Edad === 'No indicada'
              ? '' : fields.Edad,
            story: fields['Historia o dedicatoria'] === 'Sin historia'
              ? '' : fields['Historia o dedicatoria'],
            consent: true,
            youtubeConsent: fields['Autorización YouTube'] === 'Autorizado',
            consentVersion: '2026-12-12-v1',
            inMemory: false,
            status: 'approved',
            submittedAt: message.timestamp,
            image: {
              _type: 'image',
              asset: {
                _type: 'reference',
                _ref: upload.document._id,
              },
            },
          },
        })
      }

      stage = 'Actualizar Discord'

      await api(
        `${DISCORD}/channels/${channelId}/messages/${input.messageId}`,
        {
          method: 'PATCH',
          headers: discordHeaders,
          body: JSON.stringify({
            embeds: [{
              title: (DATASET === 'mascotas-test' ? 'Mascota aprobada (TEST)' : 'Mascota aprobada'),
              color: 3066993,
              fields: embed.fields,
              image: {
                url: `attachment://${input.petId}.webp`,
              },
              footer: {
                text: 'Publicada en ' + DATASET,
              },
            }],
            components: [],
            allowed_mentions: {parse: []},
          }),
        }
      )

      result = 'Mascota publicada correctamente en ' + DATASET + '.'

      console.log('HTTP APROBADA:', input.petId)

    } else {
      stage = 'Rechazar mascota'

      await api(
        `${DISCORD}/channels/${channelId}/messages/${input.messageId}`,
        {
          method: 'PATCH',
          headers: discordHeaders,
          body: JSON.stringify({
            embeds: [{
              title: (DATASET === 'mascotas-test' ? 'Mascota rechazada (TEST)' : 'Mascota rechazada'),
              color: 15158332,
              description: 'Solicitud descartada.',
            }],
            attachments: [],
            components: [],
            allowed_mentions: {parse: []},
          }),
        }
      )

      result = 'Mascota rechazada. No publicada.'

      console.log('HTTP RECHAZADA:', input.petId)
    }

  } catch {
    console.error('Moderacion HTTP: error en', stage)

    result =
      `No se completo la moderacion. Fase: ${stage}.`
  }

  try {
    await api(
      `${DISCORD}/webhooks/${input.applicationId}/${input.interactionToken}/messages/@original`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: result,
          allowed_mentions: {parse: []},
        }),
      }
    )
  } catch {
    console.error('No se pudo enviar la confirmacion privada')
  }
}