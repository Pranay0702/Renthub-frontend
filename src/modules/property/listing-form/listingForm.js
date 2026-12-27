export const MAX_IMAGES = 20
export const MAX_UPLOAD_MB = 30
export const EMPTY_FORM = {
  title: '', description: '', type: 'ROOM',
  pricePerMonth: '', securityDeposit: '', address: '', city: '', district: '',
  bedrooms: '', bathrooms: '', areaSqFt: '',
  furnishingStatus: 'UNFURNISHED', genderPreference: 'ANY', rules: '',
}

export const validate = (form, imageCount) => {
  const errors = {}
  if (!form.title.trim()) errors.title = 'Give your listing a title'
  if (!(Number(form.pricePerMonth) > 0)) errors.pricePerMonth = 'Enter a monthly rent above 0'
  if (form.securityDeposit !== '' && Number(form.securityDeposit) < 0) errors.securityDeposit = 'The deposit cannot be negative'
  if (!form.address.trim()) errors.address = 'Enter the street address'
  if (!form.city.trim()) errors.city = 'Enter the city'
  if (!form.district.trim()) errors.district = 'Enter the area or district'
  if (!(Number(form.bedrooms) >= 1)) errors.bedrooms = 'Enter at least 1'
  if (form.bathrooms !== '' && Number(form.bathrooms) < 1) errors.bathrooms = 'Enter at least 1, or leave this empty'
  if (form.areaSqFt !== '' && Number(form.areaSqFt) < 1) errors.areaSqFt = 'Enter at least 1, or leave this empty'
  if (imageCount === 0) errors.images = 'Add at least one photo'
  if (imageCount > MAX_IMAGES) errors.images = `A listing can have at most ${MAX_IMAGES} photos`
  return errors
}

const numberOrNull = (v) => (v === '' ? null : Number(v))

/** A saved listing as form values. */
export const toForm = (p) => ({
  title: p.title || '',
  description: p.description || '',
  type: p.propertyType || 'ROOM',
  pricePerMonth: p.pricePerMonth ?? '',
  securityDeposit: p.securityDeposit ?? '',
  address: p.address || '',
  city: p.city || '',
  district: p.district || '',
  bedrooms: p.bedrooms ?? '',
  bathrooms: p.bathrooms ?? '',
  areaSqFt: p.areaSqFt ?? '',
  furnishingStatus: p.furnishingStatus || 'UNFURNISHED',
  genderPreference: p.genderPreference || 'ANY',
  rules: p.rules || '',
})

/** Form values as the server expects them. */
export const toPayload = (form, location, amenityIds) => ({
  ...form,
  title: form.title.trim(),
  pricePerMonth: Number(form.pricePerMonth),
  securityDeposit: numberOrNull(form.securityDeposit),
  bedrooms: Number(form.bedrooms),
  bathrooms: numberOrNull(form.bathrooms),
  areaSqFt: numberOrNull(form.areaSqFt),
  latitude: Number(location.lat.toFixed(6)),
  longitude: Number(location.lng.toFixed(6)),
  amenityIds,
})
