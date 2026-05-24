import React, { useState, useEffect, useCallback } from 'react'
import api from '@/api/axios'
import { notifySuccess, notifyError } from '@/shared/utils/toast'

export default function PropertyRoomsManager({ propertyId, onRoomsChange }) {
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState({ roomLabel: '', roomNumber: '', rentAmount: '' })
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    if (!propertyId) return
    api.get(`/landlord/properties/${propertyId}/rooms`)
      .then(res => {
        const list = res.data.data || []
        setRooms(list)
        onRoomsChange?.(list.length)
      })
      .catch(() => notifyError('Could not load rooms'))
      .finally(() => setLoading(false))
  }, [propertyId, onRoomsChange])

  useEffect(() => { load() }, [load])

  const addRoom = async (e) => {
    e.preventDefault()
    if (!form.roomLabel.trim()) return notifyError('Room label is required')
    try {
      await api.post(`/landlord/properties/${propertyId}/rooms`, {
        roomLabel: form.roomLabel.trim(),
        roomNumber: form.roomNumber || null,
        rentAmount: form.rentAmount ? Number(form.rentAmount) : null,
      })
      notifySuccess('Room added')
      setForm({ roomLabel: '', roomNumber: '', rentAmount: '' })
      load()
    } catch (err) {
      notifyError(err.response?.data?.message || 'Failed to add room')
    }
  }

  const removeRoom = async (roomId) => {
    if (!window.confirm('Remove this room?')) return
    try {
      await api.delete(`/landlord/properties/${propertyId}/rooms/${roomId}`)
      notifySuccess('Room removed')
      load()
    } catch (err) {
      notifyError(err.response?.data?.message || 'Cannot remove room')
    }
  }

  if (loading) return <p className="text-muted small">Loading rooms...</p>

  return (
    <div>
      <p className="text-muted small mb-3">
        Add each rentable room in this listing. At least one room is required before you can save.
      </p>
      <form onSubmit={addRoom} className="row g-2 mb-4">
        <div className="col-md-4">
          <input className="form-control" placeholder="Room label (e.g. Room A)" value={form.roomLabel}
            onChange={e => setForm(f => ({ ...f, roomLabel: e.target.value }))} />
        </div>
        <div className="col-md-3">
          <input className="form-control" placeholder="Number" value={form.roomNumber}
            onChange={e => setForm(f => ({ ...f, roomNumber: e.target.value }))} />
        </div>
        <div className="col-md-3">
          <input type="number" className="form-control" placeholder="Rent (optional)" value={form.rentAmount}
            onChange={e => setForm(f => ({ ...f, rentAmount: e.target.value }))} />
        </div>
        <div className="col-md-2">
          <button type="submit" className="btn btn-primary w-100 rounded-pill">Add</button>
        </div>
      </form>
      {rooms.length === 0 ? (
        <p className="text-muted small">No rooms yet. Add at least one room.</p>
      ) : (
        <div className="d-flex flex-column gap-2">
          {rooms.map(r => (
            <div key={r.id} className="d-flex justify-content-between align-items-center p-3 rounded-3 border">
              <div>
                <span className="fw-bold">{r.roomLabel}</span>
                {r.roomNumber && <span className="text-muted ms-2">#{r.roomNumber}</span>}
                <div className="small text-muted">
                  Rs. {Number(r.effectiveRent || r.rentAmount || 0).toLocaleString()}/mo · {r.availabilityStatus}
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-outline-danger rounded-pill" onClick={() => removeRoom(r.id)}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
