import React from 'react'

export default function UnreadBadge({ count }) {
  return count > 0 ? <span className="badge rounded-pill bg-danger ms-1" style={{ fontSize: '0.84rem' }}>{count}</span> : null
}
