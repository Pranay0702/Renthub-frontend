import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import api, { getFullImageUrl } from '@/api/axios'
import PropertyRoomsManager from '@/shared/components/PropertyRoomsManager'
import RentHubMap from '@/shared/components/RentHubMap'

const TYPES = ['ROOM', 'FLAT', 'APARTMENT', 'HOSTEL']

export default function AddPropertyPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [existingImages, setExistingImages] = useState([])
  const [images, setImages] = useState([])
  const [image360, setImage360] = useState(null)
  const [roomCount, setRoomCount] = useState(0)
  const [imagePreviews, setImagePreviews] = useState([])
  const [image360Preview, setImage360Preview] = useState(null)
  const [amenityList, setAmenityList] = useState([])
  const [amenityIds, setAmenityIds] = useState([])
  const [location, setLocation] = useState({ lat: 27.7172, lng: 85.3240 })

  const [form, setForm] = useState({
    title: '', description: '', type: 'ROOM',
    pricePerMonth: '', address: '', city: 'Kathmandu', district: '',
    bedrooms: '', bathrooms: '', areaSqFt: '',
  })

  useEffect(() => {
    api.get('/amenities').then(res => setAmenityList(res.data.data || [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isEdit) return
    api.get(`/properties/${id}`)
      .then(res => {
        const p = res.data.data
        setForm({
          title: p.title || '',
          description: p.description || '',
          type: p.propertyType || p.type || 'ROOM',
          pricePerMonth: p.pricePerMonth || '',
          address: p.address || p.fullAddress || '',
          city: p.city || 'Kathmandu',
          district: p.district || p.area || '',
          bedrooms: p.bedrooms ?? p.totalRoomCount ?? '',
          bathrooms: p.bathrooms ?? p.bathroomCount ?? '',
          areaSqFt: p.areaSqFt || '',
        })
        if (p.latitude && p.longitude) setLocation({ lat: p.latitude, lng: p.longitude })
        setExistingImages(p.images || [])
      })
      .catch(() => { notifyError('Property not found'); navigate('/landlord/dashboard') })
      .finally(() => setLoading(false))
  }, [id, isEdit, navigate])

  const refreshRoomCount = useCallback(() => {
    if (!isEdit || !id) return
    api.get(`/landlord/properties/${id}/rooms`)
      .then(res => setRoomCount((res.data.data || []).length))
      .catch(() => {})
  }, [id, isEdit])

  useEffect(() => { refreshRoomCount() }, [refreshRoomCount])

  // Geocoding suggestions
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const suggestionRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionRef.current && !suggestionRef.current.contains(e.target)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const previews = images.map(img => URL.createObjectURL(img))
    setImagePreviews(previews)
    return () => previews.forEach(url => URL.revokeObjectURL(url))
  }, [images])

  useEffect(() => {
    if (image360) {
      const url = URL.createObjectURL(image360)
      setImage360Preview(url)
      return () => URL.revokeObjectURL(url)
    }
    setImage360Preview(null)
  }, [image360])

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleImageChange = (e) => {
    if (e.target.files) {
      setImages(prev => [...prev, ...Array.from(e.target.files)])
    }
  }

  const handleImage360Change = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImage360(e.target.files[0])
    }
  }

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index))
  }

  const removeImage360 = () => setImage360(null)

  const deleteExistingImage = async (imageId) => {
    if (!window.confirm('Delete this image?')) return
    try {
      await api.delete(`/landlord/properties/${id}/images/${imageId}`)
      setExistingImages(prev => prev.filter(img => img.id !== imageId))
      notifySuccess('Image removed')
    } catch (err) {
      notifyError(err.response?.data?.message || 'Failed to delete image')
    }
  }

  // Forward Geocoding (Typing address)
  const handleAddressType = async (e) => {
    const query = e.target.value
    setForm(p => ({ ...p, address: query }))

    if (query.length > 3) {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Nepal')}&addressdetails=1&limit=5`)
        const data = await res.json()
        setSuggestions(data)
        setShowSuggestions(true)
      } catch (err) {
        console.error("Geocoding failed", err)
      }
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }

  const selectSuggestion = (s) => {
    const lat = parseFloat(s.lat)
    const lng = parseFloat(s.lon)
    setLocation({ lat, lng })

    const addr = s.address || {}
    setForm(prev => ({
      ...prev,
      address: s.name || addr.road || addr.suburb || s.display_name.split(',')[0],
      city: addr.city || addr.town || addr.village || prev.city,
      district: addr.county || addr.state_district || prev.district
    }))

    setSuggestions([])
    setShowSuggestions(false)
  }

  // Reverse Geocoding (Clicking map)
  const handleMapClick = async (lat, lng) => {
    setLocation({ lat, lng })
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`)
      const data = await res.json()
      if (data && data.address) {
        const addr = data.address
        setForm(prev => ({
          ...prev,
          address: data.name || addr.road || addr.suburb || prev.address,
          city: addr.city || addr.town || addr.village || prev.city,
          district: addr.county || addr.state_district || prev.district
        }))
      }
    } catch (err) {
      console.error("Reverse geocoding failed", err)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.bedrooms || Number(form.bedrooms) < 1) {
      notifyError('Number of rooms is required (minimum 1)')
      return
    }
    if (existingImages.length + images.length === 0) {
      notifyError('Add at least one property photo')
      return
    }

    setSaving(true)
    try {
      const payload = {
        ...form,
        pricePerMonth: parseFloat(form.pricePerMonth),
        bedrooms: parseInt(form.bedrooms, 10),
        bathrooms: form.bathrooms ? parseInt(form.bathrooms, 10) : null,
        areaSqFt: form.areaSqFt ? parseInt(form.areaSqFt, 10) : null,
        latitude: location.lat,
        longitude: location.lng,
        amenityIds: amenityIds.length ? amenityIds : undefined,
      }

      let propertyId = id
      if (isEdit) {
        await api.put(`/landlord/properties/${id}`, payload)
      } else {
        const res = await api.post('/landlord/properties', payload)
        propertyId = res.data.data.id
      }

      if (images.length > 0) {
        const fd = new FormData()
        images.forEach(img => fd.append('files', img))
        await api.post(`/landlord/properties/${propertyId}/images?is360=false`, fd)
      }

      if (image360) {
        const fd = new FormData()
        fd.append('file', image360)
        await api.post(`/landlord/properties/${propertyId}/tours`, fd)
      }

      if (!isEdit) {
        notifySuccess('Listing created. Add rentable rooms below, then save again.')
        navigate(`/landlord/properties/${propertyId}/edit`, { replace: true })
        return
      }

      const roomsRes = await api.get(`/landlord/properties/${propertyId}/rooms`)
      const count = (roomsRes.data.data || []).length
      setRoomCount(count)
      if (count < 1) {
        notifyError('Add at least one rentable room before saving')
        return
      }

      notifySuccess('Listing saved successfully')
      navigate('/landlord/dashboard')
    } catch (err) {
      notifyError(err.response?.data?.message || `Failed to ${isEdit ? 'update' : 'create'} property`)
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
              ? 'Update details, photos, and rentable rooms in one place.'
              : 'Fill out the details below to publish your listing to students.'}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Basic info */}
          <div className="section-divider mb-4 fs-5"><i className="bi bi-info-circle me-2 text-primary" />Basic Information</div>
          <div className="row g-4 mb-5">
            <div className="col-12">
              <label className="form-label">Property Title *</label>
              <input type="text" className="form-control py-3" name="title" value={form.title} onChange={handleChange} required placeholder="e.g. Spacious Sunny Flat near KU" />
            </div>
            <div className="col-md-6">
              <label className="form-label">Property Type *</label>
              <select className="form-select py-3" name="type" value={form.type} onChange={handleChange} required>
                {TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Monthly Rent (Rs.) *</label>
              <div className="position-relative">
                <span className="position-absolute fw-bold" style={{ left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>Rs.</span>
                <input type="number" className="form-control py-3 ps-5" name="pricePerMonth" value={form.pricePerMonth} onChange={handleChange} required min="0" placeholder="15000" />
              </div>
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" name="description" value={form.description} onChange={handleChange} rows={5} placeholder="Describe the atmosphere, nearby conveniences, house rules, etc..." />
            </div>
          </div>

          {/* Media Uploads */}
          <div className="section-divider mb-4 fs-5"><i className="bi bi-images me-2 text-primary" />Media</div>
          <div className="row g-4 mb-5">
            {existingImages.length > 0 && (
              <div className="col-12">
                <label className="form-label">Current images</label>
                <div className="d-flex gap-2 flex-wrap mt-2">
                  {existingImages.map((img) => (
                    <div key={img.id} className="position-relative shadow-sm" style={{ width: 100, height: 100, borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                      <img src={getFullImageUrl(img.imageUrl)} alt="" className="w-100 h-100 object-fit-cover" />
                      {isEdit && (
                        <button type="button" onClick={() => deleteExistingImage(img.id)}
                          className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 rounded-circle p-0"
                          style={{ width: 24, height: 24 }}>
                          <i className="bi bi-trash" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="col-12">
              <label className="form-label">{isEdit ? 'Add more images' : 'Photos'} <span className="text-muted fw-normal">(required)</span></label>
              <input type="file" className="form-control py-2" accept="image/*" multiple onChange={handleImageChange} />

              {imagePreviews.length > 0 && (
                <div className="d-flex gap-2 mt-3 flex-wrap">
                  {imagePreviews.map((src, i) => (
                    <div key={i} className="position-relative shadow-sm group hover-lift" style={{ width: 100, height: 100, borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                      <img src={src} alt="Preview" className="w-100 h-100 object-fit-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 rounded-circle d-flex align-items-center justify-content-center p-0 opacity-75 hover-opacity-100"
                        style={{ width: 24, height: 24 }}
                      >
                        <i className="bi bi-x" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="col-12">
              <label className="form-label">360° Virtual Tour Image <span className="text-muted fw-normal">(Optional, spherical panorama)</span></label>
              <input type="file" className="form-control py-2" accept="image/*" onChange={handleImage360Change} />
              {image360Preview && (
                <div className="mt-3 position-relative shadow-sm border border-primary group hover-lift" style={{ width: 150, height: 100, borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  <img src={image360Preview} alt="360 Preview" className="w-100 h-100 object-fit-cover" />
                  <div className="position-absolute bottom-0 w-100 text-center bg-primary text-white" style={{ fontSize: '0.7rem', padding: '2px 0' }}>360° IMAGE</div>
                  <button
                    type="button"
                    onClick={removeImage360}
                    className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 rounded-circle d-flex align-items-center justify-content-center p-0 opacity-75 hover-opacity-100"
                    style={{ width: 24, height: 24 }}
                  >
                    <i className="bi bi-x" />
                  </button>
                </div>
              )}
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
                className="form-control py-3"
                name="address"
                value={form.address}
                onChange={handleAddressType}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true) }}
                required
                placeholder="e.g. 15 Gairidhara Street, Ward 2"
                autoComplete="off"
              />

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
              <input type="text" className="form-control py-3" name="city" value={form.city} onChange={handleChange} required placeholder="e.g. Kathmandu" />
            </div>

            <div className="col-md-6">
              <label className="form-label">District *</label>
              <input type="text" className="form-control py-3" name="district" value={form.district} onChange={handleChange} required placeholder="e.g. Kathmandu" />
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
              <label className="form-label">Number of rooms *</label>
              <input type="number" className="form-control py-3" name="bedrooms" value={form.bedrooms} onChange={handleChange} min="1" required placeholder="e.g. 2" />
            </div>
            <div className="col-md-4">
              <label className="form-label">Bathrooms</label>
              <input type="number" className="form-control py-3" name="bathrooms" value={form.bathrooms} onChange={handleChange} min="0" placeholder="e.g. 1" />
            </div>
            <div className="col-md-4">
              <label className="form-label">Area (sq. ft.)</label>
              <input type="number" className="form-control py-3" name="areaSqFt" value={form.areaSqFt} onChange={handleChange} min="0" placeholder="e.g. 600" />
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
              <div className="section-divider mb-4 fs-5"><i className="bi bi-door-open me-2 text-primary" />Rentable rooms ({roomCount}) *</div>
              <div className="mb-5 p-4 rounded-4 border" style={{ background: 'var(--bg-elevated)' }}>
                <PropertyRoomsManager propertyId={id} onRoomsChange={refreshRoomCount} />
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
