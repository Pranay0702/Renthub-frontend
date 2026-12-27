import { afterEach, describe, expect, it, vi } from 'vitest'
import { errorMessage, getFullImageUrl, NO_IMAGE, smallImage } from '@/api/axios'
import { bookingStatus, wasAccepted } from '@/shared/utils/bookingStatus'
import { daysFromToday, formatDay, greeting, timeAgo, toLocalDateString } from '@/shared/utils/dates'
import { addressLine, initials, rupees, titleCase } from '@/shared/utils/format'
import { notificationRoute } from '@/shared/utils/notifications'

afterEach(() => { vi.useRealTimers() })
const setNow = (...parts) => { vi.useFakeTimers(); vi.setSystemTime(new Date(...parts)) }

describe('format', () => {
  it('writes rupees with separators', () => {
    expect(rupees(26000)).toBe('Rs. 26,000')
    expect(rupees(null)).toBe('Rs. 0')
  })
  it('makes initials from any name', () => {
    expect(initials('Anisha Rai')).toBe('AR')
    expect(initials('  sita  devi  rai ')).toBe('SD')
    expect(initials('')).toBe('?')
  })
  it('turns server codes into words', () => expect(titleCase('SEMI_FURNISHED')).toBe('Semi Furnished'))
  it('leaves out missing address parts', () => {
    expect(addressLine('Lazimpat Road', null, 'Kathmandu')).toBe('Lazimpat Road, Kathmandu')
    expect(addressLine(undefined, '')).toBe('Address not given')
  })
})

describe('dates', () => {
  it('keeps the local day just after midnight', () => {
    expect(toLocalDateString(new Date(2027, 0, 5, 0, 10))).toBe('2027-01-05')
    expect(formatDay('2027-02-01')).toBe('Feb 1, 2027')
    expect(formatDay(null)).toBe('')
  })
  it('counts days over the end of a year', () => {
    setNow(2026, 11, 31, 12)
    expect(daysFromToday(1)).toBe('2027-01-01')
  })
  it('describes how long ago something happened', () => {
    setNow(2027, 0, 10, 12)
    expect(timeAgo(new Date(2027, 0, 10, 11, 59, 40))).toBe('Just now')
    expect(timeAgo(new Date(2027, 0, 10, 11))).toBe('1 hour ago')
    expect(timeAgo(new Date(2027, 0, 7, 12))).toBe('3 days ago')
  })
  it('greets by time of day', () => {
    setNow(2027, 0, 10, 9)
    expect(greeting()).toBe('Good morning')
    vi.setSystemTime(new Date(2027, 0, 10, 20))
    expect(greeting()).toBe('Good evening')
  })
})

describe('photos', () => {
  it('uses the small version of uploaded photos and keeps the full one as a fallback', () => {
    expect(smallImage('/uploads/properties/abc.jpg')).toMatchObject({ src: '/uploads/properties/abc-small.jpg', 'data-full': '/uploads/properties/abc.jpg' })
  })
  it('shows the placeholder when there is no photo', () => expect(getFullImageUrl(null)).toBe(NO_IMAGE))
})

describe('server messages', () => {
  it('prefers what the server said', () => {
    expect(errorMessage({ response: { data: { message: 'Room is taken' } } })).toBe('Room is taken')
    expect(errorMessage({ request: {} })).toMatch(/Cannot reach the server/)
    expect(errorMessage({}, 'Failed')).toBe('Failed')
  })
})

describe('bookings and notifications', () => {
  it('knows which bookings were accepted', () => {
    expect(['PENDING', 'CONFIRMED', 'COMPLETED', 'REJECTED', 'CANCELLED'].filter(wasAccepted)).toEqual(['CONFIRMED', 'COMPLETED'])
    expect(bookingStatus('CONFIRMED').label).toBe('Confirmed')
  })
  it('opens the right page for each role', () => {
    expect(notificationRoute('BOOKING_REQUEST', 'LANDLORD')).toBe('/landlord/bookings')
    expect(notificationRoute('PAYMENT_SUCCESS', 'STUDENT')).toBe('/student/payments')
    expect(notificationRoute('VERIFICATION_REQUEST', 'ADMIN')).toBe('/admin/dashboard')
    expect(notificationRoute('VERIFICATION_APPROVED', 'STUDENT')).toBe('/profile?tab=verification')
  })
})
