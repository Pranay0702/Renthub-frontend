import React, { useState } from 'react'

export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="pw-field">
      <input {...props} type={visible ? 'text' : 'password'} className="form-control" />
      <button type="button" onClick={() => setVisible(v => !v)} aria-label={visible ? 'Hide password' : 'Show password'}>
        <i className={`bi bi-eye${visible ? '-slash' : ''}`} />
      </button>
    </div>
  )
}
