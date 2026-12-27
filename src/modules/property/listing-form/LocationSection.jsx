import React from 'react'
import RentHubMap from '@/shared/components/RentHubMap'
import FieldError from './FieldError'
import { useAddressSearch } from './useAddressSearch'

export default function LocationSection({ form, errors, cities, location, onChange, onAddress, onLocation }) {
  const invalid = (name) => (errors[name] ? 'is-invalid' : '')
  const { boxRef, suggestions, reopen, search, select, pickOnMap } = useAddressSearch({ cities, onAddress, onLocation })

  return (
    <>
      <h2 className="form-part">Location</h2>
      <div className="row g-4 mb-5">
        <div className="col-12 position-relative" ref={boxRef}>
          <label className="form-label d-flex justify-content-between">
            <span>Street Address * <span className="text-muted fw-normal">start typing to search</span></span>
          </label>
          <input
            type="text"
            className={`form-control ${invalid('address')}`}
            name="address"
            value={form.address}
            onChange={e => { onChange(e); search(e.target.value) }}
            onFocus={reopen}
            required
            placeholder="e.g. 15 Gairidhara Street, Ward 2"
            autoComplete="off"
          />
          <FieldError message={errors.address} />

          {/* Autocomplete Dropdown */}
          {suggestions.length > 0 && (
            <div className="position-absolute w-100 mt-1 bg-surface border border-light" style={{ zIndex: 1050, borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'var(--bg-surface)' }}>
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  className="p-3 border-bottom border-light cursor-pointer dropdown-item-hover"
                  style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                  onClick={() => select(s)}
                  onMouseOver={(e) => e.currentTarget.style.background = 'var(--primary-light)'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <div className="fw-bold text-dark">{s.name || s.display_name.split(',')[0]}</div>
                  <div className="small text-muted">{s.display_name}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="listing-city">City *</label>
          <input id="listing-city" type="text" list="nepal-cities" className={`form-control ${invalid('city')}`} name="city" value={form.city} onChange={onChange} required placeholder="e.g. Kathmandu" />
          <datalist id="nepal-cities">{cities.map(c => <option key={c} value={c} />)}</datalist>
          <FieldError message={errors.city} />
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="listing-district">Area or district *</label>
          <input id="listing-district" type="text" className={`form-control ${invalid('district')}`} name="district" value={form.district} onChange={onChange} required placeholder="e.g. Kathmandu" />
          <FieldError message={errors.district} />
        </div>

        <div className="col-12 mt-4">
          <label className="form-label mb-2 d-flex justify-content-between align-items-center">
            <span>Exact spot, <span className="text-muted fw-normal">click the map to move the pin</span></span>

          </label>
          <RentHubMap
            center={[location.lat, location.lng]}
            zoom={14}
            height={350}
            markerPosition={[location.lat, location.lng]}
            interactive
            onLocationSelect={pickOnMap}
          />
        </div>
      </div>
    </>
  )
}
