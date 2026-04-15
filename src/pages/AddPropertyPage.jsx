import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '../api/axios'

const TYPES = ['ROOM', 'FLAT', 'APARTMENT', 'HOSTEL']
const CITIES = ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Pokhara', 'Chitwan', 'Biratnagar', 'Birgunj', 'Dharan']

export default function AddPropertyPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title: '', description: '', type: 'ROOM',
    pricePerMonth: '', address: '', city: '', district: '',
    latitude: '', longitude: '', bedrooms: '', bathrooms: '',
    areaSqFt: '', amenities: '',
  })

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        ...form,
        pricePerMonth: parseFloat(form.pricePerMonth),
        bedrooms:  form.bedrooms  ? parseInt(form.bedrooms)  : null,
        bathrooms: form.bathrooms ? parseInt(form.bathrooms) : null,
        areaSqFt:  form.areaSqFt  ? parseFloat(form.areaSqFt) : null,
        latitude:  form.latitude  ? parseFloat(form.latitude)  : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null,
      }
      await api.post('/landlord/properties', payload)
      toast.success('Property listed successfully!')
      navigate('/landlord/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create property')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container py-4" style={{ maxWidth: 800 }}>
      <button className="btn-back" onClick={() => navigate('/landlord/dashboard')}>
        <i className="bi bi-arrow-left" /> Back to Dashboard
      </button>

      <div className="add-property-card">
        <h4 className="fw-bold mb-1" style={{ color: 'var(--secondary)' }}>Add New Property</h4>
        <p className="text-muted mb-4 small">Fill in the details below to list your property</p>

        <form onSubmit={handleSubmit}>
          {/* Basic info */}
          <div className="section-divider">Basic Information</div>
          <div className="row g-3 mb-4">
            <div className="col-12">
              <label className="form-label">Property Title *</label>
              <input type="text" className="form-control" name="title" value={form.title} onChange={handleChange} required placeholder="e.g. Cozy Room near Pulchowk Campus" />
            </div>
            <div className="col-md-6">
              <label className="form-label">Property Type *</label>
              <select className="form-select" name="type" value={form.type} onChange={handleChange} required>
                {TYPES.map(t => <option key={t} value={t}>{t.charAt(0)+t.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Monthly Rent (Rs.) *</label>
              <div className="position-relative">
                <span className="position-absolute fw-semibold" style={{ left: 12, top: '50%', transform: 'translateY(-50%)', color: '#adb5bd', fontSize: '0.9rem' }}>Rs.</span>
                <input type="number" className="form-control ps-5" name="pricePerMonth" value={form.pricePerMonth} onChange={handleChange} required min="0" placeholder="8000" />
              </div>
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" name="description" value={form.description} onChange={handleChange} rows={4} placeholder="Describe the property — amenities, rules, nearby landmarks..." />
            </div>
          </div>

          {/* Location */}
          <div className="section-divider">Location</div>
          <div className="row g-3 mb-4">
            <div className="col-12">
              <label className="form-label">Street Address *</label>
              <input type="text" className="form-control" name="address" value={form.address} onChange={handleChange} required placeholder="House No., Street, Ward" />
            </div>
            <div className="col-md-6">
              <label className="form-label">City *</label>
              <select className="form-select" name="city" value={form.city} onChange={handleChange} required>
                <option value="">Select city...</option>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">District *</label>
              <input type="text" className="form-control" name="district" value={form.district} onChange={handleChange} required placeholder="e.g. Kathmandu" />
            </div>
            <div className="col-md-6">
              <label className="form-label">Latitude <span className="text-muted fw-normal">(optional)</span></label>
              <input type="number" className="form-control" name="latitude" value={form.latitude} onChange={handleChange} step="any" placeholder="27.7172" />
            </div>
            <div className="col-md-6">
              <label className="form-label">Longitude <span className="text-muted fw-normal">(optional)</span></label>
              <input type="number" className="form-control" name="longitude" value={form.longitude} onChange={handleChange} step="any" placeholder="85.3240" />
            </div>
          </div>

          {/* Property specs */}
          <div className="section-divider">Property Details</div>
          <div className="row g-3 mb-4">
            <div className="col-md-4">
              <label className="form-label">Bedrooms</label>
              <input type="number" className="form-control" name="bedrooms" value={form.bedrooms} onChange={handleChange} min="0" placeholder="1" />
            </div>
            <div className="col-md-4">
              <label className="form-label">Bathrooms</label>
              <input type="number" className="form-control" name="bathrooms" value={form.bathrooms} onChange={handleChange} min="0" placeholder="1" />
            </div>
            <div className="col-md-4">
              <label className="form-label">Area (sq. ft.)</label>
              <input type="number" className="form-control" name="areaSqFt" value={form.areaSqFt} onChange={handleChange} min="0" placeholder="250" />
            </div>
            <div className="col-12">
              <label className="form-label">Amenities <span className="text-muted fw-normal">(comma separated)</span></label>
              <input type="text" className="form-control" name="amenities" value={form.amenities} onChange={handleChange} placeholder="WiFi, Water, Parking, Kitchen, Laundry" />
              <div className="text-muted mt-1" style={{ fontSize: '0.8rem' }}>
                <i className="bi bi-info-circle me-1" />
                Enter amenities separated by commas
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="d-flex gap-3 pt-2">
            <button type="submit" className="btn-rh btn-rh-primary px-4 py-2" disabled={loading}>
              {loading
                ? <><span className="spinner-border spinner-border-sm me-2" />Creating...</>
                : <><i className="bi bi-plus-lg me-1" />List Property</>}
            </button>
            <button type="button" className="btn-rh btn-rh-ghost px-4 py-2" onClick={() => navigate('/landlord/dashboard')}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
