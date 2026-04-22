import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import api, { getFullImageUrl } from '@/api/axios'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

const TYPES = ['ROOM', 'FLAT', 'APARTMENT', 'HOSTEL']

const MapClicker = ({ onMapClick }) => {
  useMapEvents({ click(e) { onMapClick(e.latlng.lat, e.latlng.lng) } })
  return null
}

const MapUpdater = ({ center }) => {
  const map = useMap()
  useEffect(() => { map.flyTo(center, 14, { animate: true }) }, [center, map])
  return null
}

export default function EditPropertyPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading]           = useState(true)
  const [saving, setSaving]             = useState(false)
  const [existingImages, setExistingImages] = useState([])
  const [newImages, setNewImages]       = useState([])
  const [newImagePreviews, setNewImagePreviews] = useState([])
  const [image360, setImage360]         = useState(null)
  const [image360Preview, setImage360Preview] = useState(null)
  const [location, setLocation]         = useState({ lat: 27.7172, lng: 85.3240 })
  const [suggestions, setSuggestions]   = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const suggestionRef = useRef(null)

  const [form, setForm] = useState({
    title: '', description: '', type: 'ROOM',
    pricePerMonth: '', address: '', city: 'Kathmandu', district: '',
    bedrooms: '', bathrooms: '', areaSqFt: '', amenities: '',
  })

  // Load existing property
  useEffect(() => {
    api.get(`/properties/${id}`)
      .then(res => {
        const p = res.data.data
        setForm({
          title:        p.title        || '',
          description:  p.description  || '',
          type:         p.type         || 'ROOM',
          pricePerMonth: p.pricePerMonth || '',
          address:      p.address      || '',
          city:         p.city         || 'Kathmandu',
          district:     p.district     || '',
          bedrooms:     p.bedrooms     ?? '',
          bathrooms:    p.bathrooms    ?? '',
          areaSqFt:     p.areaSqFt     || '',
          amenities:    Array.isArray(p.amenities) ? p.amenities.join(', ') : (p.amenities || ''),
        })
        if (p.latitude && p.longitude) {
          setLocation({ lat: p.latitude, lng: p.longitude })
        }
        setExistingImages(p.images || [])
      })
      .catch(() => { toast.error('Property not found'); navigate('/landlord/dashboard') })
      .finally(() => setLoading(false))
  }, [id])

  // Click-outside for address suggestions
  useEffect(() => {
    const h = (e) => { if (suggestionRef.current && !suggestionRef.current.contains(e.target)) setShowSuggestions(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  // New image previews
  useEffect(() => {
    const urls = newImages.map(f => URL.createObjectURL(f))
    setNewImagePreviews(urls)
    return () => urls.forEach(u => URL.revokeObjectURL(u))
  }, [newImages])

  // 360 preview
  useEffect(() => {
    if (image360) {
      const url = URL.createObjectURL(image360)
      setImage360Preview(url)
      return () => URL.revokeObjectURL(url)
    }
    setImage360Preview(null)
  }, [image360])

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const removeNewImage = (index) => {
    setNewImages(prev => prev.filter((_, i) => i !== index))
  }

  const deleteExistingImage = async (imageId) => {
    if (!window.confirm("Are you sure you want to delete this image? It will be removed immediately.")) return
    try {
      await api.delete(`/landlord/properties/${id}/images/${imageId}`)
      setExistingImages(prev => prev.filter(img => img.id !== imageId))
      toast.success("Image deleted successfully")
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete image")
    }
  }

  // Forward geocoding
  const handleAddressType = async (e) => {
    const query = e.target.value
    setForm(p => ({ ...p, address: query }))
    if (query.length > 3) {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Nepal')}&addressdetails=1&limit=5`)
        const data = await res.json()
        setSuggestions(data)
        setShowSuggestions(true)
      } catch { /* silently ignore */ }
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
      address:  s.name || addr.road || addr.suburb || s.display_name.split(',')[0],
      city:     addr.city || addr.town || addr.village || prev.city,
      district: addr.county || addr.state_district || prev.district,
    }))
    setSuggestions([])
    setShowSuggestions(false)
  }

  // Reverse geocoding on map click
  const handleMapClick = async (lat, lng) => {
    setLocation({ lat, lng })
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`)
      const data = await res.json()
      if (data?.address) {
        const addr = data.address
        setForm(prev => ({
          ...prev,
          address:  data.name || addr.road || addr.suburb || prev.address,
          city:     addr.city || addr.town || addr.village || prev.city,
          district: addr.county || addr.state_district || prev.district,
        }))
      }
    } catch { /* silently ignore */ }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      // 1. Update core property data
      const payload = {
        ...form,
        pricePerMonth: parseFloat(form.pricePerMonth),
        bedrooms:  form.bedrooms  !== '' ? parseInt(form.bedrooms)   : null,
        bathrooms: form.bathrooms !== '' ? parseInt(form.bathrooms)  : null,
        areaSqFt:  form.areaSqFt  !== '' ? parseFloat(form.areaSqFt) : null,
        latitude:  location.lat,
        longitude: location.lng,
      }
      await api.put(`/landlord/properties/${id}`, payload)

      // 2. Upload new images if any
      if (newImages.length > 0) {
        const imgForm = new FormData()
        newImages.forEach(img => imgForm.append('images', img))
        await api.post(`/landlord/properties/${id}/images?is360=false`, imgForm, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
      }

      // 3. Upload 360 image if selected
      if (image360) {
        const form360 = new FormData()
        form360.append('images', image360)
        await api.post(`/landlord/properties/${id}/images?is360=true`, form360, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
      }

      toast.success('Property updated successfully!')
      navigate('/landlord/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update property')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="spinner-overlay"><div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} /></div>
  )

  return (
    <div className="container py-5 animate-fade-in" style={{ maxWidth: 900 }}>
      <button className="btn-back mb-4" onClick={() => navigate('/landlord/dashboard')}>
        <i className="bi bi-arrow-left" /> Back to Dashboard
      </button>

      <div className="panel p-5 border-0 shadow-sm" style={{ background: 'var(--bg-surface)' }}>
        <div className="text-center mb-5">
          <h2 className="fw-bolder mb-2" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>Edit Property</h2>
          <p className="text-muted fs-5">Update your listing — changes go live immediately.</p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Basic Info */}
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
              <textarea className="form-control" name="description" value={form.description} onChange={handleChange} rows={5} placeholder="Describe the atmosphere, nearby conveniences, house rules..." />
            </div>
          </div>

          {/* Media */}
          <div className="section-divider mb-4 fs-5"><i className="bi bi-images me-2 text-primary" />Media</div>
          <div className="row g-4 mb-5">
            {/* Existing images */}
            {existingImages.length > 0 && (
              <div className="col-12">
                <label className="form-label">Current Images</label>
                <div className="d-flex gap-2 flex-wrap mt-2">
                  {existingImages.map((img, i) => (
                    <div key={i} className="position-relative shadow-sm group hover-lift" style={{ width: 100, height: 100, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: img.is360 ? '2px solid var(--primary)' : '2px solid var(--border-light)' }}>
                      <img src={getFullImageUrl(img.imageUrl)} alt="" className="w-100 h-100 object-fit-cover" />
                      {img.is360 && <div className="position-absolute bottom-0 w-100 text-center bg-primary text-white" style={{ fontSize: '0.6rem', padding: '1px 0' }}>360°</div>}
                      {img.isPrimary && <div className="position-absolute top-0 start-0 badge bg-success" style={{ fontSize: '0.55rem', margin: 4 }}>Main</div>}
                      <button 
                        type="button" 
                        onClick={() => deleteExistingImage(img.id)}
                        className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 rounded-circle d-flex align-items-center justify-content-center p-0 opacity-75 hover-opacity-100" 
                        style={{ width: 24, height: 24 }}
                        title="Delete Image"
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="col-12">
              <label className="form-label">Add New Images <span className="text-muted fw-normal">(appended to existing)</span></label>
              <input type="file" className="form-control py-2" accept="image/*" multiple onChange={e => setNewImages(Array.from(e.target.files))} />
              {newImagePreviews.length > 0 && (
                <div className="d-flex gap-2 mt-3 flex-wrap">
                  {newImagePreviews.map((src, i) => (
                    <div key={i} className="position-relative shadow-sm group hover-lift" style={{ width: 100, height: 100, borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                      <img src={src} alt="New" className="w-100 h-100 object-fit-cover" />
                      <button 
                        type="button" 
                        onClick={() => removeNewImage(i)}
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
              <label className="form-label">Replace 360° Virtual Tour <span className="text-muted fw-normal">(Optional, spherical panorama)</span></label>
              <input type="file" className="form-control py-2" accept="image/*" onChange={e => e.target.files?.[0] && setImage360(e.target.files[0])} />
              {image360Preview && (
                <div className="mt-3 position-relative shadow-sm border border-primary group hover-lift" style={{ width: 150, height: 100, borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  <img src={image360Preview} alt="360 Preview" className="w-100 h-100 object-fit-cover" />
                  <div className="position-absolute bottom-0 w-100 text-center bg-primary text-white" style={{ fontSize: '0.7rem', padding: '2px 0' }}>360° NEW</div>
                  <button 
                    type="button" 
                    onClick={() => setImage360(null)}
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
              <label className="form-label">Street Address * <span className="text-muted fw-normal">(Type to search)</span></label>
              <input
                type="text" className="form-control py-3" name="address"
                value={form.address} onChange={handleAddressType}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true) }}
                required placeholder="e.g. 15 Gairidhara Street, Ward 2" autoComplete="off"
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="position-absolute w-100 mt-1 shadow-lg" style={{ zIndex: 1050, borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'var(--bg-surface)', border: '1px solid var(--border-light)' }}>
                  {suggestions.map((s, i) => (
                    <div key={i} className="p-3 border-bottom" style={{ cursor: 'pointer', transition: 'background 0.2s', borderColor: 'var(--border-light)' }}
                      onClick={() => selectSuggestion(s)}
                      onMouseOver={e => e.currentTarget.style.background = 'var(--primary-light)'}
                      onMouseOut={e => e.currentTarget.style.background = 'transparent'}>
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
                <span>Pinpoint on Map <span className="text-muted fw-normal">(Click map to update exact location)</span></span>
                <span className="badge bg-light text-dark border">Lat: {location.lat.toFixed(4)}, Lng: {location.lng.toFixed(4)}</span>
              </label>
              <div className="rounded-4 overflow-hidden border shadow-sm" style={{ height: 350, zIndex: 0 }}>
                <MapContainer center={[location.lat, location.lng]} zoom={13} style={{ height: '100%', width: '100%' }} attributionControl={false}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[location.lat, location.lng]} />
                  <MapClicker onMapClick={handleMapClick} />
                  <MapUpdater center={[location.lat, location.lng]} />
                </MapContainer>
              </div>
            </div>
          </div>

          {/* Property Specs */}
          <div className="section-divider mb-4 fs-5"><i className="bi bi-house-gear me-2 text-primary" />Property Specs</div>
          <div className="row g-4 mb-5">
            <div className="col-md-4">
              <label className="form-label">Bedrooms</label>
              <input type="number" className="form-control py-3" name="bedrooms" value={form.bedrooms} onChange={handleChange} min="0" placeholder="e.g. 2" />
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
              <input type="text" className="form-control py-3" name="amenities" value={form.amenities} onChange={handleChange} placeholder="e.g. WiFi, Hot Water, Parking, Security" />
              <div className="text-muted mt-2" style={{ fontSize: '0.85rem' }}>
                <i className="bi bi-info-circle me-1" /> Separate multiple amenities with commas.
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="d-flex justify-content-end gap-3 pt-4 border-top">
            <button type="button" className="btn-rh btn-rh-ghost px-4 py-3" onClick={() => navigate('/landlord/dashboard')}>
              Cancel
            </button>
            <button type="submit" className="btn-rh btn-rh-primary px-5 py-3 shadow-lg" disabled={saving} style={{ fontSize: '1.1rem' }}>
              {saving
                ? <><span className="spinner-border spinner-border-sm me-2" />Saving Changes...</>
                : <><i className="bi bi-check-circle-fill me-2" />Save Changes</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
