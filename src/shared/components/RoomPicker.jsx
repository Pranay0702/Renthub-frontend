import React from 'react'

export default function RoomPicker({ rooms, selectedId, onSelect }) {
  if (!rooms?.length) {
    return (
      <p className="text-muted small mb-0">
        No individual rooms configured — booking applies to the whole listing.
      </p>
    )
  }

  return (
    <div className="row g-2">
      {rooms.map(room => {
        const available = room.availabilityStatus === 'AVAILABLE'
        const selected = selectedId === room.id
        return (
          <div key={room.id} className="col-12 col-sm-6">
            <button
              type="button"
              disabled={!available}
              className={`room-picker-card w-100 text-start ${selected ? 'selected' : ''} ${!available ? 'occupied' : ''}`}
              onClick={() => available && onSelect(room.id)}
            >
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="fw-bold">{room.roomLabel}</div>
                  {room.roomNumber && <small className="text-muted">#{room.roomNumber}</small>}
                </div>
                <span className={`badge rounded-pill ${available ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
                  {available ? 'Available' : room.availabilityStatus}
                </span>
              </div>
              <div className="mt-2 fw-semibold text-primary">
                Rs. {Number(room.effectiveRent || room.rentAmount || 0).toLocaleString()}/mo
              </div>
            </button>
          </div>
        )
      })}
    </div>
  )
}
