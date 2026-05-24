import { getFullImageUrl } from '@/api/axios'

/** Normalize API favorite row (flat or nested property) for list UIs */
export function mapFavorite(f) {
  if (!f) return null
  const p = f.property
  const title = f.propertyTitle || p?.title || 'Property'
  const city = f.propertyCity || p?.city || ''
  const address = f.propertyAddress || p?.address || p?.fullAddress || ''
  const price = f.pricePerMonth ?? p?.pricePerMonth ?? p?.rentAmount
  let imageUrl = f.primaryImageUrl
  if (!imageUrl && p?.images?.length) {
    const primary = p.images.find(i => i.isPrimary || i.primary || i.isCover) || p.images[0]
    imageUrl = primary?.imageUrl
  }
  return {
    id: f.id,
    propertyId: f.propertyId || p?.id,
    propertyTitle: title,
    propertyAddress: address,
    propertyCity: city,
    pricePerMonth: price,
    primaryImageUrl: imageUrl ? getFullImageUrl(imageUrl) : null,
    createdAt: f.createdAt,
  }
}
