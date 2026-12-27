import React from 'react'
import { rupees, titleCase } from '@/shared/utils/format'

export default function RoomPicker({ rooms, selectedId, onSelect }) {
  if (!rooms?.length) {
    return (
      <p className="muted mb-0">
        You book the whole home.
      </p>
    )
  }

  return (
    <div className="d-grid gap-2">
      {rooms.map(room => {
        const available = room.availabilityStatus === 'AVAILABLE'
        return (
          <button key={room.id} type="button" disabled={!available} aria-pressed={selectedId === room.id}
            className={`room-picker-card d-flex justify-content-between align-items-center text-start${selectedId === room.id ? ' selected' : ''}${available ? '' : ' occupied'}`}
            onClick={() => onSelect(room.id)}>
            <span><strong>{room.roomLabel}</strong>{room.roomNumber && <span className="muted"> no. {room.roomNumber}</span>}</span>
            <span>{available ? `${rupees(room.effectiveRent || room.rentAmount)} a month` : titleCase(room.availabilityStatus)}</span>
          </button>
        )
      })}
    </div>
  )
}
