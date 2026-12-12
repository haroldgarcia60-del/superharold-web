import Link from 'next/link'


export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Política de cookies | SuperHarOld',
  description: 'Política de cookies de superharold.es',
  robots: {index: false, follow: false},
}

export default function LegalPage() {
  
  

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 text-zinc-100">

      <Link href="/" className="text-sm text-amber-400 hover:underline">
        ← Volver al inicio
      </Link>

      <header className="my-8">
        <p className="mb-2 text-sm font-bold uppercase tracking-widest text-amber-400">
          SuperHarOld
        </p>

        <h1 className="text-3xl font-black md:text-4xl">
          Política de cookies
        </h1>

        <p className="mt-3 text-sm text-zinc-400">
          Última actualización: 12 de diciembre de 2026
        </p>
      </header>

      

      <article className="space-y-8 rounded-2xl border border-zinc-700 bg-zinc-900 p-6 leading-relaxed text-zinc-300 md:p-8
        [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-amber-400
        [&_p]:mb-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5
        [&_a]:text-amber-400 [&_a]:underline">

        <section>
  <h2>1. Qué son las cookies</h2>

  <p>
    Las cookies son pequeños archivos que pueden almacenarse
    en el dispositivo del usuario durante la navegación.
    Existen también tecnologías similares de almacenamiento
    e identificación.
  </p>
</section>

<section>
  <h2>2. Cookies y tecnologías necesarias</h2>

  <p>
    El sitio puede utilizar tecnologías necesarias para su
    funcionamiento, seguridad y prevención de abusos.
  </p>

  

  
</section>

<section>
  <h2>3. Cookies de análisis</h2>

  <p>
    Actualmente no se utiliza Google Analytics.
    En las comprobaciones realizadas en la página de inicio
    no se han detectado cookies propias almacenadas.
    El sitio no muestra publicidad de Google AdSense.
  </p>
</section>

<section>
  <h2>4. Cookies publicitarias</h2>

  <p>
    Actualmente el sitio web no muestra publicidad de Google AdSense. Está prevista la futura incorporación de Google AdSense.
    Cuando se active, podrán utilizarse cookies y tecnologías
    similares para mostrar, personalizar y medir anuncios.
  </p>

  <p>
    Las cookies no necesarias sujetas a consentimiento
    no deberán activarse antes de obtenerlo.
  </p>

  <p>
    Más información en la
    {' '}
    <a href="https://policies.google.com/technologies/ads?hl=es">
      política de publicidad de Google
    </a>.
  </p>
</section>

<section>
  <h2>5. Gestión del consentimiento</h2>

  <p>
    Cuando se incorporen tecnologías sujetas a consentimiento,
    se ofrecerá un mecanismo para aceptar, rechazar y configurar
    las preferencias correspondientes.
  </p>

  <p>
    El usuario podrá modificar o retirar su consentimiento
    posteriormente.
  </p>

  <p>
    También puede consultar las opciones de configuración
    y eliminación de cookies disponibles en su navegador.
  </p>
</section>

<section>
  <h2>6. Información adicional</h2>

  <p>
    Consulta nuestra
    {' '}
    <Link href="/privacidad">política de privacidad</Link>
    {' '}
    para conocer cómo se tratan los datos personales.
  </p>
</section>

      <section id="mascotas-privacidad-v1">
  <h2>Protección del formulario de mascotas</h2>

  <p>
    El formulario utiliza Cloudflare Turnstile para prevenir
    envíos automatizados, spam y abusos.
  </p>

  <p>
    Este servicio puede procesar información técnica del
    navegador y del dispositivo para verificar las solicitudes.
    Su finalidad es la seguridad, no la personalización publicitaria.
  </p>

  <p>
    Más información en la
    {' '}
    <a href="https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/">
      información de privacidad de Cloudflare Turnstile
    </a>.
  </p>
</section>
</article>

      <nav className="mt-8 flex flex-wrap gap-5 text-sm text-amber-400">
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/cookies">Cookies</Link>
        <Link href="/aviso-legal">Aviso legal</Link>
      </nav>

    </main>
  )
}