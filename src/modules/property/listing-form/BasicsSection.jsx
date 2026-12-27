import React from 'react'
import { PROPERTY_TYPES } from '@/shared/utils/constants'
import { titleCase } from '@/shared/utils/format'
import FieldError from './FieldError'

export default function BasicsSection({ form, errors, onChange }) {
  const invalid = (name) => (errors[name] ? 'is-invalid' : '')

  return (
    <>
      <h2 className="form-part">The basics</h2>
      <div className="row g-4 mb-5">
        <div className="col-12">
          <label className="form-label" htmlFor="listing-title">Property Title *</label>
          <input id="listing-title" type="text" className={`form-control ${invalid('title')}`} name="title" value={form.title} onChange={onChange} required placeholder="e.g. Spacious Sunny Flat near KU" />
          <FieldError message={errors.title} />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="listing-type">Property Type *</label>
          <select id="listing-type" className="form-select" name="type" value={form.type} onChange={onChange} required>
            {PROPERTY_TYPES.map(t => <option key={t} value={t}>{titleCase(t)}</option>)}
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="listing-pricePerMonth">Monthly Rent (Rs.) *</label>
          <div className="position-relative">
            <span className="position-absolute fw-bold" style={{ left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>Rs.</span>
            <input id="listing-pricePerMonth" type="number" className={`form-control ps-5 ${invalid('pricePerMonth')}`} name="pricePerMonth" value={form.pricePerMonth} onChange={onChange} required min="0" placeholder="15000" />
          </div>
          <FieldError message={errors.pricePerMonth} />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="listing-description">Description</label>
          <textarea id="listing-description" className="form-control" name="description" value={form.description} onChange={onChange} rows={5} placeholder="Describe the atmosphere, nearby conveniences, house rules, etc..." />
        </div>
      </div>
    </>
  )
}
