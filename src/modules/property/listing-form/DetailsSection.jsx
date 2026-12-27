import React from 'react'
import { FURNISHING, GENDER_PREFERENCES } from '@/shared/utils/constants'
import FieldError from './FieldError'

export default function DetailsSection({ form, errors, amenityList, amenityIds, onChange, onToggleAmenity }) {
  const invalid = (name) => (errors[name] ? 'is-invalid' : '')

  return (
    <>
      <h2 className="form-part">Details</h2>
      <div className="row g-4 mb-5">
        <div className="col-md-4">
          <label className="form-label" htmlFor="listing-bedrooms">Bedrooms *</label>
          <input id="listing-bedrooms" type="number" className={`form-control ${invalid('bedrooms')}`} name="bedrooms" value={form.bedrooms} onChange={onChange} min="1" required placeholder="e.g. 2" />
          <FieldError message={errors.bedrooms} />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="listing-bathrooms">Bathrooms</label>
          <input id="listing-bathrooms" type="number" className={`form-control ${invalid('bathrooms')}`} name="bathrooms" value={form.bathrooms} onChange={onChange} min="1" placeholder="e.g. 1" />
          <FieldError message={errors.bathrooms} />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="listing-areaSqFt">Area (sq. ft.)</label>
          <input id="listing-areaSqFt" type="number" className={`form-control ${invalid('areaSqFt')}`} name="areaSqFt" value={form.areaSqFt} onChange={onChange} min="1" placeholder="e.g. 600" />
          <FieldError message={errors.areaSqFt} />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="listing-furnishing">Furnishing</label>
          <select id="listing-furnishing" className="form-select" name="furnishingStatus" value={form.furnishingStatus} onChange={onChange}>
            {FURNISHING.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="listing-gender">Who can rent</label>
          <select id="listing-gender" className="form-select" name="genderPreference" value={form.genderPreference} onChange={onChange}>
            {GENDER_PREFERENCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="listing-deposit">Security deposit (Rs.)</label>
          <input id="listing-deposit" type="number" min="0" className={`form-control ${invalid('securityDeposit')}`} name="securityDeposit" value={form.securityDeposit} onChange={onChange} placeholder="Optional" />
          <FieldError message={errors.securityDeposit} />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="listing-rules">House rules</label>
          <textarea id="listing-rules" className="form-control" name="rules" rows={3} value={form.rules} onChange={onChange} placeholder="e.g. No smoking. Gate closes at 10 pm." />
        </div>
        <div className="col-12">
          <label className="form-label">Amenities</label>
          <div className="d-flex flex-wrap gap-2">
            {amenityList.map(a => (
              <button key={a.id} type="button"
                className="chip" aria-pressed={amenityIds.includes(a.id)}
                onClick={() => onToggleAmenity(a.id)}>
                {a.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
