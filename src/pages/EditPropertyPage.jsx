import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '../api/axios'

const TYPES  = ['ROOM', 'FLAT', 'APARTMENT', 'HOSTEL']
const CITIES = ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Pokhara', 'Chitwan', 'Biratnagar', 'Birgunj', 'Dharan']

export default function EditPropertyPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [form, setForm]           = useState(null)

  useEffect(() => {
    api.get(`/properties/${id}`)
      .then(res => {
        const p = res.data.data
        setForm({
          title:        p.title       || '',
          description:  p.description || '',
          type:         p.type        || 'ROOM',
          pricePerMonth: p.pricePerMonth || '',
          address:      p.address     || '',
          city:         p.city        || '',
          district:     p.district    || '',
          latitude:     p.latitude    || '',
          longitude:    p.longitude   || '',
          bedrooms:     p.bedrooms    ?? '',
          bathrooms:    p.bathrooms   ?? '',
          areaSqFt:     p.areaSqFt    || '',
          amenities:    p.amenities?.join(', ') || '',
        })
      })
      .catch(() => { toast.error('Property not found'); navigate('/landlord/dashboard') })
      .finally(() => setLoading(false))
  }, [id])

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        pricePerMonth: parseFloat(form.pricePerMonth),
        bedrooms:  form.bedrooms  !== '' ? parseInt(form.bedrooms)    : null,
        bathrooms: form.bathrooms !== '' ? parseInt(form.bathrooms)   : null,
        areaSqFt:  form.areaSqFt  !== '' ? parseFloat(form.areaSqFt)  : null,
        latitude:  form.latitude  !== '' ? parseFloat(form.latitude)  : null,
        longitude: form.longitude !== '' ? parseFloat(form.longitude) : null,
      }
      await api.put(`/landlord/properties/${id}`, payload)
      toast.success('Property updated successfully!')
      navigate('/landlord/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update property')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="spinner-overlay"><div className="spinner-border" style={{ color: 'var(--primary)' }} /></div>
  )

  return (
    <div className="container py-4" style={{ maxWidth: 800 }}>
      <button className="btn-back" onClick={() => navigate('/landlord/dashboard')}>
        <i className="bi bi-arrow-left" /> Back to Dashboard
      </button>

      <div className="add-property-card">
        <h4 className="fw-bold mb-1" style={{ color: 'var(--secondary)' }}>Edit Property</h4>
        <p className="text-muted mb-4 small">Update the details of your property listing</p>

        <form onSubmit={handleSubmit}>
          <div className="section-divider">Basic Information</div>
          <div className="row g-3 mb-4">
            <div className="col-12">
              <label className="form-label">Property Title *</label>
              <input type="text" className="form-control" name="title" value={form.title} onChange={handleChange} required />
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
                <input type="number" className="form-control ps-5" name="pricePerMonth" value={form.pricePerMonth} onChange={handleChange} required min="0" />
              </div>
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" name="description" value={form.description} onChange={handleChange} rows={4} />
            </div>
          </div>

          <div className="section-divider">Location</div>
          <div className="row g-3 mb-4">
            <div className="col-12">
              <label className="form-label">Street Address *</label>
              <input type="text" className="form-control" name="address" value={form.address} onChange={handleChange} required />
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
              <input type="text" className="form-control" name="district" value={form.district} onChange={handleChange} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Latitude</label>
              <input type="number" className="form-control" name="latitude" value={form.latitude} onChange={handleChange} step="any" />
            </div>
            <div className="col-md-6">
              <label className="form-label">Longitude</label>
              <input type="number" className="form-control" name="longitude" value={form.longitude} onChange={handleChange} step="any" />
            </div>
          </div>

          <div className="section-divider">Property Details</div>
          <div className="row g-3 mb-4">
            <div className="col-md-4">
              <label className="form-label">Bedrooms</label>
              <input type="number" className="form-control" name="bedrooms" value={form.bedrooms} onChange={handleChange} min="0" />
            </div>
            <div className="col-md-4">
              <label className="form-label">Bathrooms</label>
              <input type="number" className="form-control" name="bathrooms" value={form.bathrooms} onChange={handleChange} min="0" />
            </div>
            <div className="col-md-4">
              <label className="form-label">Area (sq. ft.)</label>
              <input type="number" className="form-control" name="areaSqFt" value={form.areaSqFt} onChange={handleChange} min="0" />
            </div>
            <div className="col-12">
              <label className="form-label">Amenities <span className="text-muted fw-normal">(comma separated)</span></label>
              <input type="text" className="form-control" name="amenities" value={form.amenities} onChange={handleChange} />
            </div>
          </div>

          <div className="d-flex gap-3 pt-2">
            <button type="submit" className="btn-rh btn-rh-primary px-4 py-2" disabled={saving}>
              {saving
                ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</>
                : <><i className="bi bi-check-lg me-1" />Save Changes</>}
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
