import {getPetsEnvironment} from './environment'
import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import sharp from 'sharp'

export const runtime = 'nodejs'

const MAX_INPUT = 3 * 1024 * 1024
const MAX_OUTPUT = 300 * 1024
const WIDTH = 1200
const HEIGHT = 900

const speciesNames: Record<string, string> = {
  dog: 'Perro',
  cat: 'Gato',
  rabbit: 'Conejo',
  bird: 'Ave',
  rodent: 'Roedor',
  reptile: 'Reptil',
  other: 'Otra mascota',
}

function fail(message: string, status = 400) {
  return NextResponse.json(
    {success: false, message},
    {status}
  )
}

async function optimizeImage(input: Buffer) {
  const options = {
    limitInputPixels: 50000000,
    failOn: 'warning' as const,
  }

  const metadata = await sharp(input, options).metadata()

  if (
    !metadata.format ||
    !['jpeg', 'png', 'webp'].includes(metadata.format)
  ) {
    throw new Error('Formato no permitido')
  }

  if ((metadata.pages || 1) > 1) {
    throw new Error('Imagen animada no permitida')
  }

  const pipeline = sharp(input, options)
    .autoOrient()
    .flatten({background: '#18181b'})
    .resize(WIDTH, HEIGHT, {
      fit: 'contain',
      background: '#18181b',
      position: 'centre',
    })

  for (const quality of [80, 70, 60, 50, 40]) {
    const output = await pipeline
      .clone()
      .webp({quality, effort: 5})
      .toBuffer()

    if (output.length <= MAX_OUTPUT) {
      return output
    }
  }

  throw new Error('No se pudo optimizar la imagen')
}

export async function POST(request: Request) {

  // Bloqueo temporal: exclusivamente pruebas locales.
  const petsEnvironment = getPetsEnvironment()

  if (!petsEnvironment) {
    return fail('La participación todavía no está abierta.', 503)
  }

  if (
    petsEnvironment.mode === 'production' &&
    process.env.PETS_SUBMISSIONS_ENABLED !== 'true'
  ) {
    return NextResponse.json(
      {
        error: 'La participacion todavia no esta disponible.',
        message: 'La participacion todavia no esta disponible.',
      },
      {status: 503}
    )
  }

  const origin = request.headers.get('origin')

  if (
    !petsEnvironment.origins.includes(origin ?? '')
  ) {
    return fail('Origen no autorizado.', 403)
  }

  const botToken = process.env.DISCORD_PETS_BOT_TOKEN
  const channelId = process.env.DISCORD_PETS_CHANNEL_ID

  if (!botToken || !channelId || !/^\d{17,20}$/.test(channelId)) {
    return fail('Bot no configurado.', 503)
  }


  const contentLength = Number(
    request.headers.get('content-length') || 0
  )

  if (contentLength > MAX_INPUT + 65536) {
    return fail('El envío supera el tamaño permitido.', 413)
  }

  try {
    const form = await request.formData()

    // Verificacion obligatoria de Cloudflare Turnstile.
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim()
    const turnstileToken = form.get('cf-turnstile-response')

    if (!turnstileSecret) {
      return fail('La verificación de seguridad no está disponible.', 503)
    }

    if (
      typeof turnstileToken !== 'string' ||
      !turnstileToken.trim() ||
      turnstileToken.length > 2048
    ) {
      return fail('Debes completar la verificación de seguridad.', 403)
    }

    const testSecrets = [
      '1x0000000000000000000000000000000AA',
      '2x0000000000000000000000000000000AA',
      '3x0000000000000000000000000000000AA',
    ]

    const isTestKey = testSecrets.includes(turnstileSecret)

    if (
      isTestKey &&
      (
        process.env.NODE_ENV !== 'development' ||
        process.env.VERCEL === '1'
      )
    ) {
      return fail('La verificación no está configurada.', 503)
    }

    try {
      const verificationForm = JSON.stringify({
        secret: turnstileSecret,
        response: turnstileToken,
      })

      const verificationResponse = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: verificationForm,
          signal: AbortSignal.timeout(10000),
          redirect: 'error',
          cache: 'no-store',
        }
      )

      const verification = await verificationResponse.json().catch(() => null)

      const allowedCodes = [
        'missing-input-secret',
        'invalid-input-secret',
        'missing-input-response',
        'invalid-input-response',
        'bad-request',
        'timeout-or-duplicate',
        'internal-error',
      ]

      const errorCodes = Array.isArray(verification?.['error-codes'])
        ? verification['error-codes'].filter(
            (code: unknown) =>
              typeof code === 'string' && allowedCodes.includes(code)
          )
        : []

      console.log(
        'Turnstile HTTP:', verificationResponse.status,
        'Codigos:', errorCodes.join(', ') || 'ninguno'
      )

      if (!verificationResponse.ok) {
        console.error('Turnstile HTTP:', verificationResponse.status)
        return fail('No se pudo realizar la verificación.', 503)
      }

      

      if (verification?.success !== true) {
        console.warn('Turnstile: solicitud bloqueada')
        return fail('Verificación no válida. Inténtalo nuevamente.', 403)
      }

      if (
        !isTestKey &&
        (
          verification.hostname !== 'www.superharold.es' ||
          verification.action !== 'community_pet'
        )
      ) {
        console.warn('Turnstile: origen o accion incorrectos')
        return fail('Verificación de seguridad no válida.', 403)
      }

      console.log('Turnstile: verificacion correcta')

    } catch {
      console.error('Turnstile: error de conexion')
      return fail('Servicio de verificación no disponible.', 503)
    }

    function text(name: string) {
      const value = form.get(name)
      return typeof value === 'string' ? value.trim() : ''
    }

    const ownerNick = text('ownerNick')
    const petName = text('petName')
    const species = text('species')
    const age = text('age')
    const story = text('story')
    const consent = text('consent')
    const youtubeValues = form.getAll('youtubeConsent')

    if (
      youtubeValues.length > 1 ||
      (youtubeValues.length === 1 && youtubeValues[0] !== 'on')
    ) {
      return fail('Autorización de YouTube no válida.')
    }

    if (
      form.getAll('consentVersion').length !== 1 ||
      form.get('consentVersion') !== '2026-12-12-v1'
    ) {
      return fail('Actualiza la página y vuelve a enviar el formulario.')
    }

    const youtubeConsent = youtubeValues.length === 1
    const photo = form.get('photo')

    if (
      !ownerNick ||
      ownerNick.length > 60 ||
      (
        petsEnvironment.mode === 'local' &&
        ownerNick !== 'TEST'
      ) ||
      (
        petsEnvironment.mode === 'production' &&
        ownerNick.toUpperCase() === 'TEST'
      )
    ) {
      return fail('Nick del participante no válido.')
    }

    if (!petName || petName.length > 60) {
      return fail('Nombre de mascota no válido.')
    }

    if (!Object.hasOwn(speciesNames, species)) {
      return fail('Especie no válida.')
    }

    if (age.length > 30 || story.length > 1000) {
      return fail('Alguno de los textos es demasiado largo.')
    }

    if (consent !== 'on' || form.getAll('consent').length !== 1 || form.get('consent') !== 'on') {
      return fail('Debes autorizar la publicación.')
    }

    if (!(photo instanceof File) || photo.size === 0) {
      return fail('Debes seleccionar una fotografía.')
    }

    if (photo.size > MAX_INPUT) {
      return fail('La fotografía supera los 3 MB.', 413)
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)) {
      return fail('Formato de fotografía no permitido.')
    }

    const original = Buffer.from(await photo.arrayBuffer())

    const isJpeg = original.subarray(0, 3).equals(
      Buffer.from([0xff, 0xd8, 0xff])
    )

    const isPng = original.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )

    const isWebp =
      original.subarray(0, 4).toString() === 'RIFF' &&
      original.subarray(8, 12).toString() === 'WEBP'

    if (!isJpeg && !isPng && !isWebp) {
      return fail('El archivo no es una imagen válida.')
    }

    let optimized: Buffer

    try {
      optimized = await optimizeImage(original)
    } catch {
      return fail('No se ha podido procesar la fotografía.')
    }

    const id = randomUUID()
    const filename = `${id}.webp`

    const originalKB = Math.round(original.length / 1024)
    const optimizedKB = Math.round(optimized.length / 1024)

    const payload = {


      allowed_mentions: {
        parse: [],
      },

      embeds: [
        {
          title: 'Nueva mascota pendiente de revisión',
          color: 15844367,

          fields: [
            {
              name: 'Mascota',
              value: petName,
              inline: true,
            },
            {
              name: 'Participante',
              value: ownerNick,
              inline: true,
            },
            {
              name: 'Especie',
              value: speciesNames[species],
              inline: true,
            },
            {
              name: 'Edad',
              value: age || 'No indicada',
              inline: true,
            },
            {
              name: 'Historia o dedicatoria',
              value: story || 'Sin historia',
            },
            {
              name: 'Autorización',
              value: 'Confirmada por el participante',
            },
            {
              name: 'Autorización YouTube',
              value: youtubeConsent ? 'Autorizado' : 'No autorizado',
            },
            {
              name: 'Versión consentimiento',
              value: '2026-12-12-v1',
            },
            {
              name: 'Entorno',
              value: petsEnvironment.dataset,
            },
            {
              name: 'Optimización',
              value: `${originalKB} KB → ${optimizedKB} KB | WebP | 1200 x 900`,
            },
            {
              name: 'Referencia',
              value: id,
            },
          ],

          image: {
            url: `attachment://${filename}`,
          },

          footer: {
            text: 'SuperHarOld - Pendiente de moderación',
          },

          timestamp: new Date().toISOString(),
        },
      ],

      components: [
        {
          type: 1,
          components: [
            {
              type: 2,
              style: 3,
              label: 'Aprobar',
              custom_id: `pets_approve:${id}`,
            },
            {
              type: 2,
              style: 4,
              label: 'Rechazar',
              custom_id: `pets_reject:${id}`,
            },
          ],
        },
      ],

      attachments: [
        {
          id: 0,
          filename,
        },
      ],
    }

    const discordForm = new FormData()

    discordForm.append(
      'payload_json',
      JSON.stringify(payload)
    )

    discordForm.append(
      'files[0]',
      new Blob(
        [new Uint8Array(optimized)],
        {type: 'image/webp'}
      ),
      filename
    )

    const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bot ${botToken}`,
        'User-Agent': 'DiscordBot (https://www.superharold.es, 1.0)',
      },
      body: discordForm,
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
    })

    if (!response.ok) {
      console.error('Discord HTTP:', response.status)
      return fail('No se ha podido recibir tu mascota. Inténtalo más tarde.', 502)
    }

    return NextResponse.json({
      success: true,
      message: '¡Mascota recibida! Tu fotografía está pendiente de revisión.',
    })

  } catch {
    return fail('No se ha podido procesar el envío.', 500)
  }
}