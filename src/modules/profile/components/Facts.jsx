import React from 'react'

/** [[label, value]] as a simple list; empty values read "Not added yet". */
export default function Facts({ rows }) {
  return (
    <dl className="facts-list">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || <span className="none">Not added yet</span>}</dd>
        </div>
      ))}
    </dl>
  )
}
