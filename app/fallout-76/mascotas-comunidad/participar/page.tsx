'use client'

import Link from 'next/link'
import Script from 'next/script'
import {useEffect, useRef, useState} from 'react'

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      theme: 'dark'
      language: string
      action: string
      size: 'flexible'
      'response-field': boolean
      'refresh-expired': 'auto'
      callback: (token: string) => void
      'expired-callback': () => void
      'timeout-callback': () => void
      'error-callback': () => void
    }
  ) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

function getTurnstile() {
  return (
    window as Window & {turnstile?: TurnstileApi}
  ).turnstile
}

export default function ParticiparPage() {
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  const [scriptReady, setScriptReady] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [securityMessage, setSecurityMessage] = useState('')

  const turnstileContainer = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  const submitLock = useRef(false)

  useEffect(() => {
    if (!scriptReady || !turnstileContainer.current) return

    const api = getTurnstile()

    if (!api || !TURNSTILE_SITE_KEY) return

    let active = true
    let id: string | null = null

    try {
      id = api.render(turnstileContainer.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'dark',
        language: 'es',
        action: 'community_pet',
        size: 'flexible',
        'response-field': false,
        'refresh-expired': 'auto',

        callback: token => {
          if (!active) return

          setTurnstileToken(token)
          setSecurityMessage('')
        },

        'expired-callback': () => {
          if (!active) return

          setTurnstileToken('')
          setSecurityMessage('Renovando la verificación de seguridad...')
        },

        'timeout-callback': () => {
          if (!active) return

          setTurnstileToken('')
          setSecurityMessage('La verificación ha caducado. Inténtalo nuevamente.')
        },

        'error-callback': () => {
          if (!active) return

          setTurnstileToken('')
          setSecurityMessage('No se ha podido completar la verificación.')
        },
      })

      widgetId.current = id

    } catch {
      setTurnstileToken('')
      setSecurityMessage('No se ha podido iniciar la verificación.')
    }

    return () => {
      active = false

      if (id !== null) {
        api.remove(id)
      }

      widgetId.current = null
    }
  }, [scriptReady])

  function resetVerification() {
    setTurnstileToken('')
    setSecurityMessage('')

    const api = getTurnstile()

    if (api && widgetId.current !== null) {
      try {
        api.reset(widgetId.current)
      } catch {
        setSecurityMessage('Recarga la página para volver a verificarte.')
      }
    }
  }

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const inputStyle =
    'w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-zinc-100 focus:border-amber-400 outline-none'

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-zinc-100">

      <Link
        href="/fallout-76/mascotas-comunidad"
        className="text-amber-400 hover:underline"
      >
        ← Volver a la galería
      </Link>

      <header className="my-8 text-center">
        <div className="mb-4 text-6xl">🐾</div>

        <h1 className="text-4xl font-black">
          Presenta a tu mascota
        </h1>

        <p className="mt-4 text-zinc-400">
          Comparte con nosotros a tu compañero de aventuras.
          Todas las mascotas son bienvenidas.
        </p>
      </header>

      <form
        className="space-y-6 rounded-2xl border border-zinc-700 bg-zinc-900 p-6 md:p-8"
        onChange={() => setMessage('')}
        onSubmit={async event => {
          event.preventDefault()

          if (!preview || error || sending || submitLock.current) return

          if (!turnstileToken) {
            setMessage('Completa la verificación de seguridad.')
            return
          }

          const currentForm = event.currentTarget
          const formData = new FormData(currentForm)

          formData.set('cf-turnstile-response', turnstileToken)

          submitLock.current = true
          setTurnstileToken('')

          setSending(true)
          setMessage('')

          try {
            const response = await fetch('/api/mascotas-comunidad', {
              method: 'POST',
              body: formData,
            })

            const result = await response.json()

            setMessage(result.message || 'Respuesta inesperada.')

            if (response.ok && result.success) {
              currentForm.reset()
              setPreview('')
              setError('')
            }
          } catch {
            setMessage('No se ha podido completar el envío.')
          } finally {
            resetVerification()
            submitLock.current = false
            setSending(false)
          }
        }}
      >

        <label className="block space-y-2">
          <span className="font-semibold">Nick del participante *</span>
          <input
            name="ownerNick"
            className={inputStyle}
            required
            maxLength={60}
            placeholder="Tu nick en la comunidad"
          />
        </label>

        <label className="block space-y-2">
          <span className="font-semibold">Nombre de la mascota *</span>
          <input
            name="petName"
            className={inputStyle}
            required
            maxLength={60}
            placeholder="¿Cómo se llama?"
          />
        </label>

        <label className="block space-y-2">
          <span className="font-semibold">Especie *</span>
          <select
            name="species"
            className={inputStyle}
            defaultValue=""
            required
          >
            <option value="" disabled>Selecciona una opción</option>
            <option value="dog">Perro</option>
            <option value="cat">Gato</option>
            <option value="rabbit">Conejo</option>
            <option value="bird">Ave</option>
            <option value="rodent">Roedor</option>
            <option value="reptile">Reptil</option>
            <option value="other">Otra mascota</option>
          </select>
        </label>

        <label className="block space-y-2">
          <span className="font-semibold">Edad (opcional)</span>
          <input
            name="age"
            className={inputStyle}
            maxLength={30}
            placeholder="Ejemplo: 5 años"
          />
        </label>

        <label className="block space-y-2">
          <span className="font-semibold">
            Cuéntanos su historia (opcional)
          </span>
          <textarea
            name="story"
            className={inputStyle}
            rows={5}
            maxLength={1000}
            placeholder="Una anécdota, una historia o una dedicatoria..."
          />
        </label>

        <div className="space-y-3">
          <label className="block space-y-3">
            <span className="font-semibold">📸 Fotografía *</span>

            <input
              type="file"
              name="photo"
              accept="image/jpeg,image/png,image/webp"
              required
              className={inputStyle}
              onChange={event => {
                const file = event.target.files?.[0]

                setError('')
                setPreview('')

                if (!file) return

                if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                  setError('Utiliza una imagen JPG, PNG o WebP.')
                  event.target.value = ''
                  return
                }

                if (file.size > 3 * 1024 * 1024) {
                  setError('La imagen no puede superar los 3 MB.')
                  event.target.value = ''
                  return
                }

                setPreview(URL.createObjectURL(file))
              }}
            />
          </label>

          <p className="text-sm text-zinc-400">
            Formatos JPG, PNG y WebP. Máximo 3 MB.
          </p>

          {error && (
            <p role="alert" className="text-red-400">
              {error}
            </p>
          )}

          {preview && (
            <div className="overflow-hidden rounded-xl border border-zinc-700">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Vista previa de tu mascota"
                className="max-h-96 w-full object-contain"
              />
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-zinc-700 bg-zinc-950 p-4 text-sm text-zinc-300">

          <h2 className="font-bold text-amber-400">
            Información sobre privacidad
          </h2>
<p>Titular: Robert Garcia</p>

          <p>
            Utilizaremos los datos que facilites para gestionar,
            revisar y publicar tu aportación conforme a las
            autorizaciones que concedas.
          </p>

          <p>
            Las aportaciones se revisan mediante Discord y las
            aprobadas se almacenan en Sanity. Cloudflare Turnstile
            nos ayuda a prevenir envíos automatizados.
          </p>

          <p>
            Puedes retirar tu autorización y solicitar la eliminación
            de tu aportación escribiendo a sup3rharold@gmail.com.
          </p>

          <a
            href="/privacidad"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block font-semibold text-amber-400 hover:underline"
          >
            Consultar política de privacidad
          </a>

        </div>

        <input
          type="hidden"
          name="consentVersion"
          value="2026-12-12-v1"
        />

        <label className="flex items-start gap-3 rounded-xl bg-zinc-800 p-4">
          <input
            type="checkbox"
            name="consent"
            value="on"
            required
            className="mt-1 h-5 w-5 shrink-0 accent-amber-400"
          />

          <span className="text-sm text-zinc-300">
            Confirmo que tengo derecho a compartir esta fotografía
            y autorizo la publicación de mi aportación en
            superharold.es.

            <span className="mt-1 block text-xs text-zinc-400">
              Obligatorio para participar.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-3 rounded-xl bg-zinc-800 p-4">
          <input
            type="checkbox"
            name="youtubeConsent"
            value="on"
            className="mt-1 h-5 w-5 shrink-0 accent-amber-400"
          />

          <span className="text-sm text-zinc-300">
            Autorizo también que mi fotografía, nick e historia
            aparezcan en los vídeos del canal SuperHarOld
            de YouTube, incluidos vídeos monetizados.

            <span className="mt-1 block text-xs text-zinc-400">
              Opcional. No afecta a tu participación en la web.
            </span>
          </span>
        </label>

        <p className="text-sm text-zinc-400">
          Evita fotografías que muestren personas, direcciones
          u otros datos personales. Todas las fotografías serán
          enviadas a nuestro canal privado de Discord para su revisión antes de publicarse.
        </p>

        <div className="space-y-3 rounded-xl border border-zinc-700 bg-zinc-950 p-4">

          <p className="text-sm font-semibold text-zinc-300">
            Verificación de seguridad
          </p>

          {TURNSTILE_SITE_KEY ? (
            <>
              <Script
                src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
                strategy="afterInteractive"
                onReady={() => setScriptReady(true)}
                onError={() => {
                  setTurnstileToken('')
                  setSecurityMessage('No se ha podido cargar Cloudflare Turnstile.')
                }}
              />

              <div ref={turnstileContainer} />

              <p role="status" className={`text-sm ${
                turnstileToken ? 'text-green-400' : 'text-zinc-400'
              }`}>
                {turnstileToken
                  ? 'Verificación completada correctamente.'
                  : securityMessage || 'Comprobando que no eres un robot...'}
              </p>

              {securityMessage && (
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => {
                    if (widgetId.current !== null) {
                      resetVerification()
                    } else {
                      window.location.reload()
                    }
                  }}
                  className="text-sm text-amber-400 hover:underline"
                >
                  Reintentar verificación
                </button>
              )}
            </>
          ) : (
            <p role="alert" className="text-sm text-red-400">
              La verificación de seguridad no está disponible.
            </p>
          )}

        </div>

        <button
          type="submit"
          disabled={sending || !turnstileToken}
          className="w-full rounded-xl bg-amber-400 p-4 text-lg font-bold text-black hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? 'Enviando mascota...' : 'Enviar mascota'}
        </button>

        {message && (
          <p role="status" className="rounded-xl border border-amber-500/40 p-4 text-amber-300">
            {message}
          </p>
        )}

      </form>

    </main>
  )
}