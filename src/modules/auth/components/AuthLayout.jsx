import React from 'react'
import Skyline from '@/modules/property/components/Skyline'

/** Sign-in, sign-up and password pages share this frame. */
export default function AuthLayout({ headline, text, children }) {
  return (
    <div className="auth">
      <div className="auth-side">
        <div className="auth-side-text">
          <h2>{headline}</h2>
          <p>{text}</p>
        </div>
        <Skyline />
      </div>
      <div className="auth-form"><div>{children}</div></div>
    </div>
  )
}
