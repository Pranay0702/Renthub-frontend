import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import * as propertyService from '@/services/propertyService'
import PropertyRoomsManager from '@/shared/components/PropertyRoomsManager'
import { useCities } from '@/shared/hooks/useCities'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import BasicsSection from '../listing-form/BasicsSection'
import DetailsSection from '../listing-form/DetailsSection'
import LocationSection from '../listing-form/LocationSection'
import MediaSection from '../listing-form/MediaSection'
import { EMPTY_FORM, toForm, toPayload, validate } from '../listing-form/listingForm'

export default function AddPropertyPage() {
  const cities = useCities().map(c => c.name)
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitted, setSubmitted] = useState(false)
  const [media, setMedia] = useState({ images: [], tours: [], videos: [] }) // already on the server
  const [images, setImages] = useState([])
  const [tours, setTours] = useState([])
  const [video, setVideo] = useState(null)
  const [roomCount, setRoomCount] = useState(0)
  const [amenityList, setAmenityList] = useState([])
  const [amenityIds, setAmenityIds] = useState([])
  const [location, setLocation] = useState({ lat: 27.7172, lng: 85.3240 })

  const errors = submitted ? validate(form, media.images.length + images.length) : {}
  useEffect(() => { propertyService.getAmenities().then(setAmenityList).catch(() => {}) }, [])

  const showMedia = (p) => setMedia({
    images: p.images || [],
    tours: p.tours360 || [],
    videos: p.videos || [],
  })

  useEffect(() => {
    if (!isEdit) return
    propertyService.getProperty(id)
      .then(p => {
        setForm(toForm(p))
        setAmenityIds(p.amenityIds || [])
        if (p.latitude != null && p.longitude != null) setLocation({ lat: Number(p.latitude), lng: Number(p.longitude) })
        showMedia(p)
      })
      .catch(err => { notifyError(errorMessage(err, 'Property not found')); navigate('/landlord/dashboard') })
      .finally(() => setLoading(false))
  }, [id, isEdit, navigate])

  const toggleAmenity = (amenityId) =>
    setAmenityIds(ids => ids.includes(amenityId) ? ids.filter(x => x !== amenityId) : [...ids, amenityId])

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  /** Uploads what was picked. Each finished file leaves the queue, so trying again never uploads it twice. */
  const uploadMedia = async (propertyId) => {
    if (images.length) {
      await propertyService.uploadImages(propertyId, images)
      setImages([])
    }
    for (const file of tours) {
      await propertyService.uploadTour(propertyId, file)
      setTours(prev => prev.filter(f => f !== file))
    }
    if (video) {
      await propertyService.uploadVideo(propertyId, video)
      setVideo(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    if (Object.keys(validate(form, media.images.length + images.length)).length) {
      notifyError('Please fix the highlighted fields')
      return
    }

    const payload = toPayload(form, location, amenityIds)
    setSaving(true)
    let propertyId = id
    try {
      if (isEdit) await propertyService.updateProperty(id, payload)
      else propertyId = (await propertyService.createProperty(payload)).id
    } catch (err) {
      notifyError(errorMessage(err, 'Could not save the listing'))
      setSaving(false)
      return
    }

    try {
      await uploadMedia(propertyId)
      notifySuccess(isEdit ? 'Listing saved' : 'Listing created. If you rent room by room, add the rooms below.')
      navigate(isEdit ? '/landlord/dashboard' : `/landlord/properties/${propertyId}/edit`, { replace: !isEdit })
    } catch (err) {
      notifyError(`The details were saved, but an upload failed: ${errorMessage(err, 'try again')}`)
      if (isEdit) propertyService.getProperty(id).then(showMedia).catch(() => {})
      // The listing exists now. Continue on its edit page so a second try does not create it again.
      else navigate(`/landlord/properties/${propertyId}/edit`, { replace: true })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="spinner-overlay">
        <div className="spinner-rh" />
      </div>
    )
  }

  return (
    <div className="container page" style={{ maxWidth: 900 }}>
      <button className="btn-back" onClick={() => navigate('/landlord/dashboard')}>
        <i className="bi bi-arrow-left" /> Back to Dashboard
      </button>

      <header className="page-head">
        <div>
          <h1>{isEdit ? 'Edit listing' : 'List your property'}</h1>
          <p>{isEdit ? 'Update details, photos and rooms in one place.' : 'Good photos and an exact location bring the most requests.'}</p>
        </div>
      </header>

      <div>
        <form onSubmit={handleSubmit} noValidate>
          <BasicsSection form={form} errors={errors} onChange={handleChange} />
          <MediaSection listingId={id} saved={media} onSavedChange={setMedia} images={images} setImages={setImages}
            tours={tours} setTours={setTours} video={video} setVideo={setVideo} errors={errors} />
          <LocationSection form={form} errors={errors} cities={cities} location={location}
            onChange={handleChange} onAddress={setForm} onLocation={setLocation} />
          <DetailsSection form={form} errors={errors} amenityList={amenityList} amenityIds={amenityIds}
            onChange={handleChange} onToggleAmenity={toggleAmenity} />

          {isEdit && (
            <>
              <h2 className="form-part">Rooms for rent ({roomCount})</h2>
              <div className="mb-5 p-4 rounded-4 border" style={{ background: 'var(--bg-elevated)' }}>
                <PropertyRoomsManager propertyId={id} onRoomsChange={setRoomCount} />
              </div>
            </>
          )}

          <div className="d-flex justify-content-end gap-3 pt-4 border-top">
            <button type="button" className="btn-rh btn-rh-ghost px-4" onClick={() => navigate('/landlord/dashboard')}>
              Cancel
            </button>
            <button type="submit" className="btn-rh btn-rh-primary px-5" disabled={saving}>
              {saving
                ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</>
                : <>{isEdit ? 'Save listing' : 'Create listing'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
