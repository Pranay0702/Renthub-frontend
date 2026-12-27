import React, { useEffect, useState } from 'react'
import { errorMessage } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { getMyBookings } from '@/services/bookingService'
import { addReview, getReviews } from '@/services/propertyService'
import Avatar from '@/shared/components/Avatar'
import { wasAccepted } from '@/shared/utils/bookingStatus'
import { notifyError, notifySuccess } from '@/shared/utils/toast'

const STARS = [1, 2, 3, 4, 5]

function Stars({ value }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5`}>
      {STARS.map(s => <i key={s} className={`bi bi-star${s <= Math.round(value) ? '-fill' : ''}`} />)}
    </span>
  )
}

export default function ReviewSection({ propertyId }) {
  const { user } = useAuth()
  const [reviews, setReviews] = useState(null)
  const [form, setForm] = useState({ rating: 0, comment: '' })
  const [submitting, setSubmitting] = useState(false)
  const [canReview, setCanReview] = useState(false)

  useEffect(() => {
    getReviews(propertyId).then(setReviews).catch(() => setReviews([]))
  }, [propertyId])

  useEffect(() => {
    if (user?.role !== 'STUDENT') return
    getMyBookings()
      .then(bookings => setCanReview(bookings.some(b => b.propertyId === propertyId && wasAccepted(b.status))))
      .catch(() => {})
  }, [propertyId, user?.role])

  if (!reviews) return null
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0
  const alreadyReviewed = reviews.some(r => r.reviewerId === user?.id)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.rating < 1) return notifyError('Please select at least 1 star')
    if (!form.comment.trim()) return notifyError('Please write a review comment')
    setSubmitting(true)
    try {
      const saved = await addReview({ propertyId, rating: form.rating, comment: form.comment.trim() })
      setReviews(prev => [saved, ...prev])
      setForm({ rating: 0, comment: '' })
      notifySuccess('Review submitted!')
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to submit review'))
    } finally { setSubmitting(false) }
  }

  return (
    <section className="detail-section">
      <h2>Reviews</h2>
      {reviews.length === 0
        ? <p className="muted">No reviews yet.{user?.role === 'STUDENT' && !canReview && ' Tenants can write one after their booking is approved.'}</p>
        : <p className="review-average"><strong>{average.toFixed(1)}</strong> <Stars value={average} /> <span className="muted">{reviews.length} review{reviews.length === 1 ? '' : 's'}</span></p>}

      {reviews.map(r => (
        <article key={r.id} className="review">
          <Avatar name={r.reviewerName || 'Tenant'} size={42} />
          <div>
            <div className="fw-semibold">{r.reviewerName || 'Tenant'}</div>
            <Stars value={r.rating} />
            <p>{r.comment}</p>
          </div>
        </article>
      ))}

      {canReview && !alreadyReviewed && (
        <form onSubmit={handleSubmit} className="review-form">
          <h3>Write a Review</h3>
          <div className="stars pick" role="radiogroup" aria-label="Your rating">
            {STARS.map(s => (
              <button type="button" key={s} role="radio" aria-checked={form.rating === s} aria-label={`${s} star${s === 1 ? '' : 's'}`} onClick={() => setForm(p => ({ ...p, rating: s }))}>
                <i className={`bi bi-star${s <= form.rating ? '-fill' : ''}`} />
              </button>
            ))}
          </div>
          <textarea className="form-control" rows={4} maxLength={500} aria-label="Your review" placeholder="What is it like to live here?" value={form.comment}
            onChange={e => setForm(p => ({ ...p, comment: e.target.value }))} required />
          <div className="d-flex justify-content-between align-items-center mt-3">
            <span className="muted">{form.comment.length}/500</span>
            <button type="submit" className="btn-rh btn-rh-primary" disabled={submitting}>{submitting ? 'Posting...' : 'Post Review'}</button>
          </div>
        </form>
      )}
    </section>
  )
}
