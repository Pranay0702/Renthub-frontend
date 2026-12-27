import { getFullImageUrl } from '@/api/axios'

/** A saved home as the list pages show it. */
export const mapFavorite = (favorite) => ({
  ...favorite,
  primaryImageUrl: favorite.primaryImageUrl ? getFullImageUrl(favorite.primaryImageUrl) : null,
})
