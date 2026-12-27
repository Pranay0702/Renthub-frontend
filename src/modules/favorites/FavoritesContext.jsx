import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { getFavoriteIds, toggleFavorite } from '@/services/favoriteService'
import { errorMessage } from '@/api/axios'
import { notifyError, notifySuccess } from '@/shared/utils/toast'

const FavoritesContext = createContext(null)
const NONE = new Set()

/** Keeps the student's saved listings in one place, so every heart on the site agrees. */
export const FavoritesProvider = ({ children }) => {
  const { user } = useAuth()
  const studentId = user?.role === 'STUDENT' ? user.id : null
  const [saved, setSaved] = useState({ owner: null, ids: NONE })

  useEffect(() => {
    if (!studentId) return
    let current = true
    getFavoriteIds()
      .then((ids) => { if (current) setSaved({ owner: studentId, ids: new Set(ids) }) })
      .catch(() => {})
    return () => { current = false }
  }, [studentId])

  const ids = saved.owner === studentId ? saved.ids : NONE

  const toggle = useCallback(async (propertyId) => {
    try {
      const isSaved = await toggleFavorite(propertyId)
      setSaved((prev) => {
        const next = new Set(prev.owner === studentId ? prev.ids : NONE)
        if (isSaved) next.add(propertyId)
        else next.delete(propertyId)
        return { owner: studentId, ids: next }
      })
      notifySuccess(isSaved ? 'Saved to favorites' : 'Removed from favorites')
      return isSaved
    } catch (err) {
      notifyError(errorMessage(err, 'Could not update favorites'))
      return null
    }
  }, [studentId])

  return (
    <FavoritesContext.Provider value={{ isSaved: (id) => ids.has(id), toggle, canSave: !user || Boolean(studentId) }}>
      {children}
    </FavoritesContext.Provider>
  )
}

export const useFavorites = () => useContext(FavoritesContext)
