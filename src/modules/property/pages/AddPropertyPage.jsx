import { useCities } from '@/shared/hooks/useCities'
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { errorMessage, getFullImageUrl, showFallbackImage } from '@/api/axios'
import * as propertyService from '@/services/propertyService'
import PropertyRoomsManager from '@/shared/components/PropertyRoomsManager'
import RentHubMap from '@/shared/components/RentHubMap'
import { FURNISHING, GENDER_PREFERENCES, PROPERTY_TYPES } from '@/shared/utils/constants'
import { titleCase } from '@/shared/utils/format'

const MAX_IMAGES = 20
const MAX_UPLOAD_MB = 30
const GEOCODER = 'https://nominatim.openstreetmap.org'
const EMPTY_FORM = {
  title: '', description: '', type: 'ROOM',
  pricePerMonth: '', securityDeposit: '', address: '', city: '', district: '',
  bedrooms: '', bathrooms: '', areaSqFt: '',
  furnishingStatus: 'UNFURNISHED', genderPreference: 'ANY', rules: '',
}

/** The map service says "Kathmandu Metropolitan City"; listings and search use "Kathmandu". */
const cityName = (addr, cities, fallback) => {
  const found = addr.city || addr.town || addr.village
  return cities.find(c => found?.toLowerCase().includes(c.toLowerCase())) || found || fallback
}

const validate = (form, imageCount) => {
  const errors = {}
  if (!form.title.trim()) errors.title = 'Give your listing a title'
  if (!(Number(form.pricePerMonth) > 0)) errors.pricePerMonth = 'Enter a monthly rent above 0'
  if (form.securityDeposit !== '' && Number(form.securityDeposit) < 0) errors.securityDeposit = 'The deposit cannot be negative'
  if (!form.address.trim()) errors.address = 'Enter the street address'
  if (!form.city.trim()) errors.city = 'Enter the city'
  if (!form.district.trim()) errors.district = 'Enter the area or district'
  if (!(Number(form.bedrooms) >= 1)) errors.bedrooms = 'Enter at least 1'
  if (form.bathrooms !== '' && Number(form.bathrooms) < 1) errors.bathrooms = 'Enter at least 1, or leave this empty'
  if (form.areaSqFt !== '' && Number(form.areaSqFt) < 1) errors.areaSqFt = 'Enter at least 1, or leave this empty'
  if (imageCount === 0) errors.images = 'Add at least one photo'
  if (imageCount > MAX_IMAGES) errors.images = `A listing can have at most ${MAX_IMAGES} photos`
  return errors
}

const numberOrNull = (v) => (v === '' ? null : Number(v))

/** Object URLs for files the user picked but has not uploaded yet. */
const usePreviews = (files) => {
  const urls = useMemo(() => files.map(f => URL.createObjectURL(f)), [files])
  useEffect(() => () => urls.forEach(u => URL.revokeObjectURL(u)), [urls])
  return urls
}

function FieldError({ message }) {
  return message ? <div className="text-danger small mt-1" role="alert"><i className="bi bi-exclamation-circle me-1" />{message}</div> : null
}

function Thumb({ src, label, onRemove, onCover, isCover }) {
  return (
    <div className="position-relative shadow-sm" style={{ width: 120, height: 100, borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <img src={src} alt={label} className="w-100 h-100 object-fit-cover" onError={showFallbackImage} />
      <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} title="Remove"
        className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 rounded-circle p-0" style={{ width: 24, height: 24, lineHeight: 1 }}>
        <i className="bi bi-x" />
      </button>
      {isCover && <span className="badge bg-primary position-absolute bottom-0 start-0 m-1">Cover</span>}
      {onCover && !isCover && (
        <button type="button" onClick={onCover} className="btn btn-light btn-sm position-absolute bottom-0 start-0 m-1 py-0 px-2" style={{ fontSize: '0.7rem' }}>
          Make cover
        </button>
      )}
    </div>
  )
}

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
  const imagePreviews = usePreviews(images)
  const tourPreviews = usePreviews(tours)

  const errors = submitted ? validate(form, media.images.length + images.length) : {}
  const invalid = (name) => (errors[name] ? 'is-invalid' : '')

  useEffect(() => { propertyService.getAmenities().then(setAmenityList).catch(() => {}) }, [])

  const showMedia = (p) => setMedia({
    images: (p.images || []).filter(i => !i.is360),
    tours: p.tours360 || [],
    videos: p.videos || [],
  })

  useEffect(() => {
    if (!isEdit) return
    propertyService.getProperty(id)
      .then(p => {
        setForm({
          title: p.title || '',
          description: p.description || '',
          type: p.propertyType || 'ROOM',
          pricePerMonth: p.pricePerMonth ?? '',
          securityDeposit: p.securityDeposit ?? '',
          address: p.address || '',
          city: p.city || '',
          district: p.district || '',
          bedrooms: p.bedrooms ?? '',
          bathrooms: p.bathrooms ?? '',
          areaSqFt: p.areaSqFt ?? '',
          furnishingStatus: p.furnishingStatus || 'UNFURNISHED',
          genderPreference: p.genderPreference || 'ANY',
          rules: p.rules || '',
        })
        setAmenityIds(p.amenityIds || [])
        if (p.latitude != null && p.longitude != null) setLocation({ lat: Number(p.latitude), lng: Number(p.longitude) })
        showMedia(p)
      })
      .catch(err => { notifyError(errorMessage(err, 'Property not found')); navigate('/landlord/dashboard') })
      .finally(() => setLoading(false))
  }, [id, isEdit, navigate])

  const handleRoomsChange = useCallback((count) => setRoomCount(count), [])

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const pickFiles = (kind, add) => (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = '' // so the same file can be picked again after removing it
    const usable = files.filter(f => f.type.startsWith(`${kind}/`) && f.size <= MAX_UPLOAD_MB * 1024 * 1024)
    if (usable.length < files.length) notifyError(`Choose ${kind} files of up to ${MAX_UPLOAD_MB} MB`)
    if (usable.length) add(usable)
  }

  const without = (index) => (list) => list.filter((_, i) => i !== index)

  const removeSaved = async (kind, itemId, request) => {
    if (!window.confirm('Delete this file from your listing?')) return
    try {
      await request(id, itemId)
      setMedia(prev => ({ ...prev, [kind]: prev[kind].filter(m => m.id !== itemId) }))
    } catch (err) {
      notifyError(errorMessage(err, 'Could not delete this file'))
    }
  }

  const makeCover = async (imageId) => {
    try {
      await propertyService.setCoverImage(id, imageId)
      setMedia(prev => ({ ...prev, images: prev.images.map(i => ({ ...i, cover: i.id === imageId, primary: i.id === imageId })) }))
      notifySuccess('Cover photo changed')
    } catch (err) {
      notifyError(errorMessage(err, 'Could not change the cover photo'))
    }
  }

  // ── Address suggestions ─────────────────────────────────────────
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const suggestionRef = useRef(null)
  const searchTimer = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionRef.current && !suggestionRef.current.contains(e.target)) setShowSuggestions(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      clearTimeout(searchTimer.current)
    }
  }, [])

  const handleAddressType = (e) => {
    const query = e.target.value
    setForm(p => ({ ...p, address: query }))
    clearTimeout(searchTimer.current)
    if (query.trim().length < 4) {
      setSuggestions([])
      return
    }
    // Wait until typing pauses: the free map service allows one request per second
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${GEOCODER}/search?format=json&accept-language=en&countrycodes=np&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`)
        const found = await res.json()
        if (searchTimer.current !== timer) return // a newer search has started
        setSuggestions(found)
        setShowSuggestions(true)
      } catch { /* suggestions are optional; the address can still be typed by hand */ }
    }, 1000)
    searchTimer.current = timer
  }

  const fillAddress = (name, addr) => setForm(prev => ({
    ...prev,
    address: name || addr.road || addr.suburb || prev.address,
    city: cityName(addr, cities, prev.city),
    district: addr.suburb || addr.neighbourhood || addr.county || addr.state_district || prev.district,
  }))

  const selectSuggestion = (s) => {
    setLocation({ lat: parseFloat(s.lat), lng: parseFloat(s.lon) })
    fillAddress(s.name || s.display_name.split(',')[0], s.address || {})
    setSuggestions([])
    setShowSuggestions(false)
  }

  const handleMapClick = async (lat, lng) => {
    setLocation({ lat, lng })
    try {
      const res = await fetch(`${GEOCODER}/reverse?format=json&accept-language=en&lat=${lat}&lon=${lng}&addressdetails=1`)
      const data = await res.json()
      if (data?.address) fillAddress(data.name, data.address)
    } catch { /* the pin is set; the address can still be typed by hand */ }
  }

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

    const payload = {
      ...form,
      title: form.title.trim(),
      pricePerMonth: Number(form.pricePerMonth),
      securityDeposit: numberOrNull(form.securityDeposit),
      bedrooms: Number(form.bedrooms),
      bathrooms: numberOrNull(form.bathrooms),
      areaSqFt: numberOrNull(form.areaSqFt),
      latitude: Number(location.lat.toFixed(6)),
      longitude: Number(location.lng.toFixed(6)),
      amenityIds,
    }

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
    <div className="container py-5 animate-fade-in" style={{ maxWidth: 900 }}>
      <button className="btn-back mb-4" onClick={() => navigate('/landlord/dashboard')}>
        <i className="bi bi-arrow-left" /> Back to Dashboard
      </button>

      <div className="panel p-5 border-0 shadow-sm" style={{ background: 'var(--bg-surface)' }}>
        <div className="text-center mb-5">
          <h2 className="fw-bolder mb-2" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>
            {isEdit ? 'Edit listing' : 'List your property'}
          </h2>
          <p className="text-muted fs-5">
            {isEdit
              ? 'Update details, photos and rooms in one place.'
              : 'Fill out the details below to publish your listing to students.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* Basic info */}
          <div className="section-divider mb-4 fs-5"><i className="bi bi-info-circle me-2 text-primary" />Basic Information</div>
          <div className="row g-4 mb-5">
            <div className="col-12">
              <label className="form-label">Property Title *</label>
              <input type="text" className={`form-control py-3 ${invalid('title')}`} name="title" value={form.title} onChange={handleChange} required placeholder="e.g. Spacious Sunny Flat near KU" />
              <FieldError message={errors.title} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Property Type *</label>
              <select className="form-select py-3" name="type" value={form.type} onChange={handleChange} required>
                {PROPERTY_TYPES.map(t => <option key={t} value={t}>{titleCase(t)}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Monthly Rent (Rs.) *</label>
              <div className="position-relative">
                <span className="position-absolute fw-bold" style={{ left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>Rs.</span>
                <input type="number" className={`form-control py-3 ps-5 ${invalid('pricePerMonth')}`} name="pricePerMonth" value={form.pricePerMonth} onChange={handleChange} required min="0" placeholder="15000" />
              </div>
              <FieldError message={errors.pricePerMonth} />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" name="description" value={form.description} onChange={handleChange} rows={5} placeholder="Describe the atmosphere, nearby conveniences, house rules, etc..." />
            </div>
          </div>

          {/* Media Uploads */}
          <div className="section-divider mb-4 fs-5"><i className="bi bi-images me-2 text-primary" />Media</div>
          <div className="row g-4 mb-5">
            <div className="col-12">
              <label className="form-label" htmlFor="listing-photos">Photos * <span className="text-muted fw-normal">(up to {MAX_IMAGES})</span></label>
              <input id="listing-photos" type="file" className={`form-control py-2 ${invalid('images')}`} accept="image/jpeg,image/png,image/webp" multiple
                onChange={pickFiles('image', files => setImages(prev => [...prev, ...files]))} />
              <FieldError message={errors.images} />
              {(media.images.length > 0 || images.length > 0) && (
                <div className="d-flex gap-2 mt-3 flex-wrap">
                  {media.images.map((img, i) => (
                    <Thumb key={img.id} src={getFullImageUrl(img.imageUrl)} label={`photo ${i + 1}`} isCover={img.cover || img.primary}
                      onCover={() => makeCover(img.id)} onRemove={() => removeSaved('images', img.id, propertyService.deleteImage)} />
                  ))}
                  {imagePreviews.map((src, i) => (
                    <Thumb key={src} src={src} label={`new photo ${i + 1}`} onRemove={() => setImages(without(i))} />
                  ))}
                </div>
              )}
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="listing-tours">360° virtual tour <span className="text-muted fw-normal">(optional panorama photos, one per room)</span></label>
              <input id="listing-tours" type="file" className="form-control py-2" accept="image/jpeg,image/png,image/webp" multiple
                onChange={pickFiles('image', files => setTours(prev => [...prev, ...files]))} />
              {(media.tours.length > 0 || tours.length > 0) && (
                <div className="d-flex gap-2 mt-3 flex-wrap">
                  {media.tours.map((t, i) => (
                    <Thumb key={t.id} src={getFullImageUrl(t.thumbnailUrl || t.tourUrl)} label={`panorama ${i + 1}`} onRemove={() => removeSaved('tours', t.id, propertyService.deleteTour)} />
                  ))}
                  {tourPreviews.map((src, i) => (
                    <Thumb key={src} src={src} label={`new panorama ${i + 1}`} onRemove={() => setTours(without(i))} />
                  ))}
                </div>
              )}
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="listing-video">Video <span className="text-muted fw-normal">(optional, up to {MAX_UPLOAD_MB} MB)</span></label>
              <input id="listing-video" type="file" className="form-control py-2" accept="video/mp4,video/webm" onChange={pickFiles('video', files => setVideo(files[0]))} />
              {video && (
                <div className="small mt-2">{video.name} <button type="button" className="btn btn-link btn-sm text-danger" onClick={() => setVideo(null)}>Remove</button></div>
              )}
              {media.videos.map(v => (
                <div key={v.id} className="d-flex align-items-end gap-2 mt-3">
                  <video src={getFullImageUrl(v.videoUrl)} controls preload="metadata" style={{ width: 240, borderRadius: 'var(--radius-md)' }} />
                  <button type="button" className="btn btn-outline-danger btn-sm rounded-pill" onClick={() => removeSaved('videos', v.id, propertyService.deleteVideo)}>Delete video</button>
                </div>
              ))}
            </div>
          </div>

          {/* Location & Map */}
          <div className="section-divider mb-4 fs-5"><i className="bi bi-geo-alt me-2 text-primary" />Location & Map</div>
          <div className="row g-4 mb-5">
            <div className="col-12 position-relative" ref={suggestionRef}>
              <label className="form-label d-flex justify-content-between">
                <span>Street Address * <span className="text-muted fw-normal">(Type to search)</span></span>
              </label>
              <input
                type="text"
                className={`form-control py-3 ${invalid('address')}`}
                name="address"
                value={form.address}
                onChange={handleAddressType}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true) }}
                required
                placeholder="e.g. 15 Gairidhara Street, Ward 2"
                autoComplete="off"
              />
              <FieldError message={errors.address} />

              {/* Autocomplete Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="position-absolute w-100 mt-1 shadow-lg bg-surface border border-light" style={{ zIndex: 1050, borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'var(--bg-surface)' }}>
                  {suggestions.map((s, i) => (
                    <div
                      key={i}
                      className="p-3 border-bottom border-light cursor-pointer dropdown-item-hover"
                      style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                      onClick={() => selectSuggestion(s)}
                      onMouseOver={(e) => e.currentTarget.style.background = 'var(--primary-light)'}
                      onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div className="fw-bold text-dark">{s.name || s.display_name.split(',')[0]}</div>
                      <div className="small text-muted">{s.display_name}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="col-md-6">
              <label className="form-label">City *</label>
              <input type="text" list="nepal-cities" className={`form-control py-3 ${invalid('city')}`} name="city" value={form.city} onChange={handleChange} required placeholder="e.g. Kathmandu" />
              <datalist id="nepal-cities">{cities.map(c => <option key={c} value={c} />)}</datalist>
              <FieldError message={errors.city} />
            </div>

            <div className="col-md-6">
              <label className="form-label">Area or district *</label>
              <input type="text" className={`form-control py-3 ${invalid('district')}`} name="district" value={form.district} onChange={handleChange} required placeholder="e.g. Kathmandu" />
              <FieldError message={errors.district} />
            </div>

            <div className="col-12 mt-4">
              <label className="form-label mb-2 d-flex justify-content-between align-items-center">
                <span>Pinpoint on Map <span className="text-muted fw-normal">(Click map to set exact location)</span></span>
                <span className="badge bg-light text-dark border">
                  Lat: {location.lat.toFixed(4)}, Lng: {location.lng.toFixed(4)}
                </span>
              </label>
              <RentHubMap
                center={[location.lat, location.lng]}
                zoom={14}
                height={350}
                markerPosition={[location.lat, location.lng]}
                interactive
                onLocationSelect={({ lat, lng }) => handleMapClick(lat, lng)}
              />
            </div>
          </div>

          {/* Details */}
          <div className="section-divider mb-4 fs-5"><i className="bi bi-house-gear me-2 text-primary" />Property Specs</div>
          <div className="row g-4 mb-5">
            <div className="col-md-4">
              <label className="form-label">Bedrooms *</label>
              <input type="number" className={`form-control py-3 ${invalid('bedrooms')}`} name="bedrooms" value={form.bedrooms} onChange={handleChange} min="1" required placeholder="e.g. 2" />
              <FieldError message={errors.bedrooms} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Bathrooms</label>
              <input type="number" className={`form-control py-3 ${invalid('bathrooms')}`} name="bathrooms" value={form.bathrooms} onChange={handleChange} min="1" placeholder="e.g. 1" />
              <FieldError message={errors.bathrooms} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Area (sq. ft.)</label>
              <input type="number" className={`form-control py-3 ${invalid('areaSqFt')}`} name="areaSqFt" value={form.areaSqFt} onChange={handleChange} min="1" placeholder="e.g. 600" />
              <FieldError message={errors.areaSqFt} />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="listing-furnishing">Furnishing</label>
              <select id="listing-furnishing" className="form-select py-3" name="furnishingStatus" value={form.furnishingStatus} onChange={handleChange}>
                {FURNISHING.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="listing-gender">Who can rent</label>
              <select id="listing-gender" className="form-select py-3" name="genderPreference" value={form.genderPreference} onChange={handleChange}>
                {GENDER_PREFERENCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="listing-deposit">Security deposit (Rs.)</label>
              <input id="listing-deposit" type="number" min="0" className={`form-control py-3 ${invalid('securityDeposit')}`} name="securityDeposit" value={form.securityDeposit} onChange={handleChange} placeholder="Optional" />
              <FieldError message={errors.securityDeposit} />
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="listing-rules">House rules</label>
              <textarea id="listing-rules" className="form-control" name="rules" rows={3} value={form.rules} onChange={handleChange} placeholder="e.g. No smoking. Gate closes at 10 pm." />
            </div>
            <div className="col-12">
              <label className="form-label">Amenities</label>
              <div className="d-flex flex-wrap gap-2">
                {amenityList.map(a => (
                  <button key={a.id} type="button"
                    className={`btn btn-sm rounded-pill ${amenityIds.includes(a.id) ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setAmenityIds(ids => ids.includes(a.id) ? ids.filter(x => x !== a.id) : [...ids, a.id])}>
                    {a.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {isEdit && (
            <>
              <div className="section-divider mb-4 fs-5"><i className="bi bi-door-open me-2 text-primary" />Rooms for rent ({roomCount})</div>
              <div className="mb-5 p-4 rounded-4 border" style={{ background: 'var(--bg-elevated)' }}>
                <PropertyRoomsManager propertyId={id} onRoomsChange={handleRoomsChange} />
              </div>
            </>
          )}

          <div className="d-flex justify-content-end gap-3 pt-4 border-top">
            <button type="button" className="btn-rh btn-rh-ghost px-4 py-3" onClick={() => navigate('/landlord/dashboard')}>
              Cancel
            </button>
            <button type="submit" className="btn-rh btn-rh-primary px-5 py-3 shadow-lg" disabled={saving} style={{ fontSize: '1.1rem' }}>
              {saving
                ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</>
                : <><i className="bi bi-check-circle-fill me-2" />{isEdit ? 'Save listing' : 'Create listing'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
