'use client'

import {useRef} from 'react'

type Props = {
  imageUrl: string
  petName: string
}

export default function PetPhoto({imageUrl, petName}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  function openPhoto() {
    dialogRef.current?.showModal()
  }

  function closePhoto() {
    dialogRef.current?.close()
  }

  return (
    <>
      <button
        type="button"
        onClick={openPhoto}
        aria-label={`Ampliar fotografía de ${petName}`}
        className="group relative block aspect-[4/3] max-h-[300px] w-full cursor-zoom-in overflow-hidden bg-zinc-900"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={`Fotografía de ${petName}`}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
        />

        <span className="absolute bottom-3 right-3 rounded-lg bg-black/75 px-3 py-2 text-xs font-medium text-white">
          Ampliar fotografía
        </span>
      </button>

      <dialog
        ref={dialogRef}
        aria-label={`Fotografía ampliada de ${petName}`}
        onClick={event => {
          if (event.target === event.currentTarget) {
            closePhoto()
          }
        }}
        className="m-auto max-h-[92dvh] w-[94vw] max-w-[1100px] overflow-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-0 text-white backdrop:bg-black/85"
      >
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 p-4">
          <h2 className="text-xl font-bold text-amber-400">
            {petName}
          </h2>

          <button
            type="button"
            onClick={closePhoto}
            aria-label="Cerrar fotografía"
            className="rounded-lg bg-zinc-800 px-4 py-2 hover:bg-zinc-700"
          >
            Cerrar
          </button>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={`Fotografía de ${petName}`}
          loading="lazy"
          className="max-h-[76dvh] w-full object-contain"
        />
      </dialog>
    </>
  )
}