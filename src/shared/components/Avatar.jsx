import React from 'react'
import { smallImage } from '@/api/axios'
import { initials } from '@/shared/utils/format'

export default function Avatar({ name, image, size = 44 }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {image ? <img {...smallImage(image)} alt="" /> : initials(name)}
    </span>
  )
}
