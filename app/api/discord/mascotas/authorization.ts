type Config = {
  applicationId?: string
  guildId?: string
  channelId?: string
  ownerId?: string
  botId?: string
}

type Interaction = {
  type?: number
  id?: string
  application_id?: string
  guild_id?: string
  channel_id?: string
  channel?: {id?: string}
  token?: string
  member?: {
    user?: {id?: string}
  }
  message?: {
    id?: string
    channel_id?: string
    author?: {id?: string}
  }
  data?: {
    component_type?: number
    custom_id?: string
  }
}

function validId(value: unknown): value is string {
  return typeof value === 'string' &&
    /^\d{17,20}$/.test(value)
}

export function authorizePetInteraction(
  i: Interaction,
  config: Config
) {
  if (
    !validId(config.applicationId) ||
    !validId(config.guildId) ||
    !validId(config.channelId) ||
    !validId(config.ownerId) ||
    !validId(config.botId)
  ) {
    return null
  }

  if (
    !i ||
    i.type !== 3 ||
    i.application_id !== config.applicationId ||
    i.guild_id !== config.guildId ||
    (i.channel_id ?? i.channel?.id) !== config.channelId ||
    i.member?.user?.id !== config.ownerId ||
    i.message?.author?.id !== config.botId ||
    i.message?.channel_id !== config.channelId ||
    i.data?.component_type !== 2 ||
    !validId(i.id) ||
    !validId(i.message?.id) ||
    typeof i.token !== 'string' ||
    !i.token ||
    typeof i.data?.custom_id !== 'string'
  ) {
    return null
  }

  const match =
    /^(pets_approve|pets_reject):([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/
      .exec(i.data.custom_id)

  if (!match) return null

  return {
    action: match[1] === 'pets_approve'
      ? 'approve' as const
      : 'reject' as const,
    petId: match[2],
    messageId: i.message.id,
    interactionId: i.id,
    applicationId: config.applicationId,
    interactionToken: i.token,
  }
}