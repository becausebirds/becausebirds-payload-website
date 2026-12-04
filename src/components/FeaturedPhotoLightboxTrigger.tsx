// components/FeaturedPhotoLightboxTrigger.tsx
'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { useLightbox } from '@/components/Lightbox'

type Props = {
  src: string
  alt: string
  width?: number | null
  height?: number | null
}

export const FeaturedPhotoLightboxTrigger: React.FC<Props> = ({
  src,
  alt,
  width,
  height,
}) => {
  const { open } = useLightbox()
  const [loaded, setLoaded] = useState(false)

  const item = {
    src,
    alt,
    width: width || 800,
    height: height || 600,
  }

  return (
    <button
      type="button"
      onClick={() => open(item)}
      className="group relative block h-full w-full cursor-pointer overflow-hidden"
      aria-label={`Enlarge ${alt}`}
    >
      {/* Blurred placeholder */}
      <Image
        src={src}
        alt=""
        aria-hidden="true"
        fill
        className="object-cover scale-110 blur-[2px]"
        sizes="80px"
      />

      {/* Full-size image fades in once loaded */}
      <Image
        src={src}
        alt={alt}
        fill
        onLoad={() => setLoaded(true)}
        sizes="(max-width: 768px) 100vw, 900px"
        className={`object-cover transition-all duration-300 group-hover:scale-[1.01] group-hover:opacity-90 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <span className="absolute right-3 top-3 rounded bg-black/40 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
        Click to enlarge
      </span>
    </button>
  )
}
