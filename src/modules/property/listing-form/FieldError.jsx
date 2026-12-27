import React from 'react'

export default function FieldError({ message }) {
  return message ? <div className="text-danger small mt-1" role="alert"><i className="bi bi-exclamation-circle me-1" />{message}</div> : null
}
