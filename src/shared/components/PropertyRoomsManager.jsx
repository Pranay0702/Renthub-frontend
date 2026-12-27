import React, { useState, useEffect, useCallback } from 'react'
import { errorMessage } from '@/api/axios'
import { addRoom as createRoom, deleteRoom, getRooms } from '@/services/propertyService'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { useConfirm } from '@/shared/components/ConfirmProvider'

export default function PropertyRoomsManager({ propertyId, onRoomsChange }) {
  const confirm = useConfirm()
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState({ roomLabel: '', roomNumber: '', rentAmount: '' })
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    if (!propertyId) return
    getRooms(propertyId)
      .then(list => {
        setRooms(list)
        onRoomsChange?.(list.length)
      })
      .catch(() => notifyError('Could not load rooms'))
      .finally(() => setLoading(false))
  }, [propertyId, onRoomsChange])

  useEffect(() => { load() }, [load])

  // Not a <form>: this sits inside the listing form, and HTML does not allow one form inside another
  const addRoom = async () => {
    if (!form.roomLabel.trim()) return notifyError('Room label is required')
    try {
      await createRoom(propertyId, {
        roomLabel: form.roomLabel.trim(),
        roomNumber: form.roomNumber || null,
        rentAmount: form.rentAmount ? Number(form.rentAmount) : null,
      })
      notifySuccess('Room added')
      setForm({ roomLabel: '', roomNumber: '', rentAmount: '' })
      load()
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to add room'))
    }
  }

  const removeRoom = async (roomId) => {
    if (!await confirm({ title: 'Remove this room?', message: 'Students can no longer ask for it.', confirmLabel: 'Remove', variant: 'danger' })) return
    try {
      await deleteRoom(propertyId, roomId)
      notifySuccess('Room removed')
      load()
    } catch (err) {
      notifyError(errorMessage(err, 'Cannot remove room'))
    }
  }

  if (loading) return <p className="text-muted small">Loading rooms...</p>

  return (
    <div>
      <p className="text-muted small mb-3">
        Renting room by room? Add each room here so students can pick one. Leave this empty to rent out the whole place.
      </p>
      <div className="row g-2 mb-4" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addRoom() } }}>
        <div className="col-md-4">
          <input className="form-control" placeholder="Room label (e.g. Room A)" value={form.roomLabel}
            onChange={e => setForm(f => ({ ...f, roomLabel: e.target.value }))} />
        </div>
        <div className="col-md-3">
          <input className="form-control" placeholder="Number" value={form.roomNumber}
            onChange={e => setForm(f => ({ ...f, roomNumber: e.target.value }))} />
        </div>
        <div className="col-md-3">
          <input type="number" min="1" className="form-control" placeholder="Rent (optional)" value={form.rentAmount}
            onChange={e => setForm(f => ({ ...f, rentAmount: e.target.value }))} />
        </div>
        <div className="col-md-2">
          <button type="button" onClick={addRoom} className="btn btn-primary w-100">Add</button>
        </div>
      </div>
      {rooms.length === 0 ? (
        <p className="text-muted small">No separate rooms. Students book the whole place.</p>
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
              <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeRoom(r.id)}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
