import React, { useState, useEffect } from 'react'
import { addressLine, rupees } from '@/shared/utils/format'
import { Link } from 'react-router-dom'
import { errorMessage, smallImage } from '@/api/axios'
import { getFavorites } from '@/services/favoriteService'
import { useFavorites } from '../FavoritesContext'
import { notifyError } from '@/shared/utils/toast'
import SavedTabs from '../components/SavedTabs'
import { mapFavorite } from '@/shared/utils/favorites'

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)
  const { toggle } = useFavorites()

  useEffect(() => {
    getFavorites()
      .then(list => setFavorites(list.map(mapFavorite)))
      .catch(err => notifyError(errorMessage(err, 'Could not load saved properties')))
      .finally(() => setLoading(false))
  }, [])

  const remove = async (propertyId) => {
    if (await toggle(propertyId) === false) {
      setFavorites(f => f.filter(fav => fav.propertyId !== propertyId))
    }
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-border text-primary" /></div>

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <h1>Saved homes</h1>
          <p>{favorites.length ? `${favorites.length} home${favorites.length === 1 ? '' : 's'} on your shortlist.` : 'Your shortlist is empty.'}</p>
        </div>
      </header>
      <SavedTabs />
      {favorites.length === 0 ? (
        <div className="panel empty">
          <i className="bi bi-heart" />
          <h3>Nothing saved yet</h3>
          <p>Tap the heart on any home and it will wait for you here.</p>
          <Link to="/search" className="btn-rh btn-rh-primary">Browse homes</Link>
        </div>
      ) : (
        <div className="row g-4">
          {favorites.map(f => (
            <div key={f.id} className="col-sm-6 col-lg-4">
              <article className="property-card">
                <Link to={`/properties/${f.propertyId}`} className="property-card-img-wrapper"><img {...smallImage(f.primaryImageUrl)} className="property-card-img" loading="lazy" alt="" /></Link>
                <button type="button" onClick={() => remove(f.propertyId)} className="icon-btn position-absolute" style={{ top: 12, right: 12 }} aria-label={`Remove ${f.propertyTitle} from saved homes`}>
                  <i className="bi bi-heart-fill text-danger" />
                </button>
                <div className="property-card-body">
                  <Link to={`/properties/${f.propertyId}`} className="property-card-title text-reset">{f.propertyTitle}</Link>
                  <div className="property-card-place">{addressLine(f.propertyAddress, f.propertyCity)}</div>
                  <div className="property-card-foot"><span className="property-card-price">{rupees(f.pricePerMonth)} <small>a month</small></span></div>
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
