import Link from 'next/link'


export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Aviso legal | SuperHarOld',
  description: 'Aviso legal de superharold.es',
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
          Aviso legal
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
  <h2>1. Identificación del titular</h2>

  <p>Nombre del proyecto: SuperHarOld.</p>
  <p>Titular: Robert Garcia</p>
  
  
  <p>Sitio web: www.superharold.es.</p>

  <p>
    Correo electrónico:
    {' '}
    <a href="mailto:sup3rharold@gmail.com">
      sup3rharold@gmail.com
    </a>
  </p>
</section>

<section>
  <h2>2. Finalidad del sitio web</h2>

  <p>
    SuperHarOld es un proyecto independiente dedicado
    a los videojuegos, guías, noticias, herramientas,
    contenidos audiovisuales y actividades de la comunidad.
  </p>
</section>

<section>
  <h2>3. Condiciones de uso</h2>

  <p>
    Los usuarios deben utilizar el sitio de forma lícita
    y respetuosa, evitando acciones que puedan perjudicar
    su funcionamiento o vulnerar los derechos de terceros.
  </p>

  <p>
    No se permiten envíos automatizados abusivos,
    contenidos ilícitos ni aportaciones que vulneren
    derechos de propiedad intelectual o privacidad.
  </p>
</section>

<section>
  <h2>4. Propiedad intelectual</h2>

  <p>
    Los contenidos originales de SuperHarOld están protegidos
    por la normativa de propiedad intelectual.
  </p>

  <p>
    Las marcas, logotipos, imágenes y elementos pertenecientes
    a videojuegos y otras empresas corresponden
    a sus respectivos titulares.
  </p>

  <p>
    SuperHarOld es un proyecto independiente de la comunidad
    y no constituye una página oficial de Bethesda
    ni de los demás titulares de los videojuegos tratados.
  </p>
</section>



<section>
  <h2>5. Contenidos y enlaces externos</h2>

  <p>
    El sitio ofrece información y contenidos divulgativos
    relacionados con videojuegos.
  </p>

  <p>
    Los contenidos pueden cambiar como consecuencia de
    actualizaciones de los juegos o de los servicios externos.
    Se procurará mantener la información actualizada.
  </p>

  <p>
    Los sitios externos enlazados disponen de sus propias
    condiciones y políticas de privacidad.
  </p>
</section>

<section>
  <h2>6. Publicidad y colaboraciones</h2>

  <p>
    Actualmente el sitio no muestra publicidad de Google AdSense. En el futuro podrá incorporar publicidad, enlaces de afiliación
    y colaboraciones comerciales, que se identificarán
    cuando corresponda.
  </p>
</section>

<section>
  <h2>7. Privacidad y cookies</h2>

  <p>
    Consulta nuestra
    {' '}
    <Link href="/privacidad">política de privacidad</Link>
    {' '}
    y nuestra
    {' '}
    <Link href="/cookies">política de cookies</Link>.
  </p>
</section>

<section>
  <h2>8. Legislación aplicable</h2>

  <p>
    El sitio se rige por la normativa española y europea
    que resulte aplicable, sin perjuicio de los derechos
    reconocidos a los usuarios por la legislación vigente.
  </p>
</section>

      <section id="mascotas-privacidad-v1">
  <h2>Participación en mascotas de la comunidad</h2>

  <p>
    Esta iniciativa es gratuita, voluntaria y no constituye
    un concurso ni implica premios económicos.
  </p>

  <p>
    Los participantes conservan los derechos que les correspondan
    sobre sus fotografías y contenidos, y autorizan únicamente
    los usos expresamente aceptados en el formulario.
  </p>

  <p>
    No deben enviarse fotografías de personas ni información
    privada de terceros, domicilios u otros datos personales
    innecesarios.
  </p>

  <p>
    SuperHarOld podrá rechazar o retirar aportaciones que
    incumplan estas condiciones.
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