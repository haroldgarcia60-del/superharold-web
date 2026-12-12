import {getPetsEnvironment} from '../../mascotas-comunidad/environment'
import {after} from 'next/server'
import {moderatePet} from './moderation'
import {authorizePetInteraction} from './authorization'
import {NextResponse} from 'next/server'
import {createPublicKey, verify} from 'node:crypto'

export const runtime = 'nodejs'
export const maxDuration = 120
export const dynamic = 'force-dynamic'

function unauthorized() {
  return NextResponse.json(
    {error: 'Firma no valida'},
    {status: 401}
  )
}

export async function POST(request: Request) {

  // Exclusivamente pruebas locales.
  if (!getPetsEnvironment()) {
    return NextResponse.json(
      {error: 'Moderacion no habilitada'},
      {status: 503}
    )
  }

  const publicKey = process.env.DISCORD_PETS_PUBLIC_KEY

  if (!publicKey || !/^[a-fA-F0-9]{64}$/.test(publicKey)) {
    return NextResponse.json(
      {error: 'Discord no configurado'},
      {status: 503}
    )
  }

  const signature = request.headers.get(
    'x-signature-ed25519'
  )

  const timestamp = request.headers.get(
    'x-signature-timestamp'
  )

  if (
    !signature ||
    !/^[a-fA-F0-9]{128}$/.test(signature) ||
    !timestamp ||
    !/^\d{10}$/.test(timestamp)
  ) {
    return unauthorized()
  }

  const now = Math.floor(Date.now() / 1000)

  if (Math.abs(now - Number(timestamp)) > 300) {
    return unauthorized()
  }

  const rawBody = Buffer.from(
    await request.arrayBuffer()
  )

  if (rawBody.length > 65536) {
    return NextResponse.json(
      {error: 'Solicitud demasiado grande'},
      {status: 413}
    )
  }

  try {
    const key = createPublicKey({
      key: Buffer.concat([
        Buffer.from('302a300506032b6570032100', 'hex'),
        Buffer.from(publicKey, 'hex'),
      ]),
      format: 'der',
      type: 'spki',
    })

    const valid = verify(
      null,
      Buffer.concat([
        Buffer.from(timestamp, 'utf8'),
        rawBody,
      ]),
      key,
      Buffer.from(signature, 'hex')
    )

    if (!valid) {
      return unauthorized()
    }

  } catch {
    return unauthorized()
  }

  let interaction

  try {
    interaction = JSON.parse(rawBody.toString('utf8'))
  } catch {
    return NextResponse.json(
      {error: 'JSON no valido'},
      {status: 400}
    )
  }

  if (interaction?.type === 1) {
    console.log('Discord: PING verificado')

    return NextResponse.json({
      type: 1,
    })
  }

  if (interaction?.type === 3) {
    const authorized = authorizePetInteraction(interaction, {
      applicationId: process.env.DISCORD_PETS_APPLICATION_ID,
      guildId: process.env.DISCORD_PETS_GUILD_ID,
      channelId: process.env.DISCORD_PETS_CHANNEL_ID,
      ownerId: process.env.DISCORD_PETS_OWNER_ID,
      botId: process.env.DISCORD_PETS_BOT_ID,
    })

    if (!authorized) {
      return NextResponse.json({
        type: 4,
        data: {
          content: 'No tienes autorizacion para esta operacion.',
          flags: 64,
          allowed_mentions: {parse: []},
        },
      })
    }

    after(async () => {
      await moderatePet(authorized)
    })

    return NextResponse.json({
      type: 5,
      data: {
        flags: 64,
      },
    })
  }

  return NextResponse.json(
    {error: 'Interaccion no soportada'},
    {status: 400}
  )
}