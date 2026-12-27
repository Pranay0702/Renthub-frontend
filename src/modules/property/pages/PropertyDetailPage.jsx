import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useFavorites } from '@/modules/favorites/FavoritesContext'
import Viewer360 from '@/modules/property/components/Viewer360'
import PropertyCard from '@/modules/property/components/PropertyCard'
import { errorMessage, getFullImageUrl, NO_IMAGE, showFallbackImage } from '@/api/axios'
import * as propertyService from '@/services/propertyService'
import { createBooking, getMyBookings } from '@/services/bookingService'
import { findThread, sendMessage } from '@/services/messageService'
import ReportModal from '@/shared/components/ReportModal'
import RoomPicker from '@/shared/components/RoomPicker'
import RentHubMap from '@/shared/components/RentHubMap'
import { getListingStatusLabel } from '@/shared/utils/listingStatus'
import { wasAccepted } from '@/shared/utils/bookingStatus'
import { daysFromToday } from '@/shared/utils/dates'
import { addressLine, rupees, titleCase } from '@/shared/utils/format'
import { GENDER_PREFERENCES } from '@/shared/utils/constants'

// ── Amenity icon helper ──────────────────────────────────────────
const getAmenityIcon = (name) => {
   const n = name.toLowerCase()
   if (n.includes('wifi') || n.includes('internet')) return 'bi-wifi'
   if (n.includes('kitchen') || n.includes('cooking')) return 'bi-cup-hot'
   if (n.includes('security') || n.includes('guard')) return 'bi-shield-check'
   if (n.includes('gym') || n.includes('fitness')) return 'bi-bicycle'
   if (n.includes('parking') || n.includes('garage')) return 'bi-car-front'
   if (n.includes('ac') || n.includes('air')) return 'bi-snow'
   if (n.includes('water') || n.includes('plumbing')) return 'bi-droplet-fill'
   if (n.includes('electric') || n.includes('power')) return 'bi-lightning-charge'
   if (n.includes('heating') || n.includes('heater')) return 'bi-fire'
   if (n.includes('laundry') || n.includes('washer')) return 'bi-postage-heart'
   return 'bi-check-circle'
}

// ── Reviews sub-component ────────────────────────────────────────
function ReviewSection({ propertyId }) {
   const { user } = useAuth()
   const [reviews, setReviews] = useState([])
   const [form, setForm] = useState({ rating: 0, comment: '' })
   const [submitting, setSubmitting] = useState(false)
   const [revLoading, setRevLoading] = useState(true)
   const [canReview, setCanReview] = useState(null)
   const [alreadyReviewed, setAlreadyReviewed] = useState(false)

   useEffect(() => {
      propertyService.getReviews(propertyId)
         .then(list => {
            setReviews(list)
            if (user) setAlreadyReviewed(list.some(r => r.reviewerId === user.id))
         })
         .catch(() => { })
         .finally(() => setRevLoading(false))
   }, [propertyId, user])

   useEffect(() => {
      if (!user || user.role !== 'STUDENT') return
      getMyBookings()
         .then(bookings => setCanReview(bookings.some(b => b.propertyId === propertyId && wasAccepted(b.status))))
         .catch(() => setCanReview(false))
   }, [propertyId, user])

   const safeReviews = Array.isArray(reviews) ? reviews : []
   const avgRating = safeReviews.length
      ? (safeReviews.reduce((s, r) => s + r.rating, 0) / safeReviews.length).toFixed(1)
      : null

   const handleSubmit = async (e) => {
      e.preventDefault()
      if (form.rating < 1) return notifyError('Please select at least 1 star')
      if (!form.comment.trim()) return notifyError('Please write a review comment')
      setSubmitting(true)
      try {
         const newReview = await propertyService.addReview({ propertyId, rating: form.rating, comment: form.comment.trim() })
         setReviews(prev => [newReview, ...prev])
         setForm({ rating: 0, comment: '' })
         setAlreadyReviewed(true)
         notifySuccess('Review submitted!')
      } catch (err) {
         notifyError(errorMessage(err, 'Failed to submit review'))
      } finally { setSubmitting(false) }
   }

   if (revLoading) return <div className="text-muted py-3">Loading reviews...</div>

   return (
      <div className="mb-5 pb-5 border-bottom">
         <div className="d-flex flex-wrap align-items-center gap-4 mb-4">
            <h3 className="fw-bold text-main mb-0" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>
               Reviews
            </h3>
            {avgRating && (
               <div className="d-flex align-items-center gap-2 px-3 py-2 rounded-pill shadow-sm"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)' }}>
                  <span className="fw-bolder text-main" style={{ fontFamily: 'Outfit', fontSize: '1.25rem' }}>{avgRating}</span>
                  <div>
                     {[1, 2, 3, 4, 5].map(s => (
                        <i key={s} className={`bi bi-star${s <= Math.round(avgRating) ? '-fill' : ''} text-warning`} style={{ fontSize: '0.85rem' }} />
                     ))}
                  </div>
                  <span className="text-muted small fw-medium">({safeReviews.length} review{safeReviews.length !== 1 && 's'})</span>
               </div>
            )}
         </div>

         {safeReviews.length === 0 && (
            <div className="p-5 text-center rounded-4 mb-4" style={{ background: 'rgba(0,0,0,0.01)', border: '1px dashed var(--border-light)' }}>
               <i className="bi bi-chat-square-heart text-muted mb-3 d-block" style={{ fontSize: '2.5rem' }} />
               <p className="text-muted fw-medium mb-0">No reviews yet. Be the first to share your experience!</p>
            </div>
         )}

         <div className="d-flex flex-column gap-3 mb-5">
            {safeReviews.map(r => (
               <div key={r.id} className="p-4 rounded-4"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
                  <div className="d-flex justify-content-between align-items-start mb-3">
                     <div className="d-flex align-items-center gap-3">
                        <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold shadow-sm"
                           style={{ width: 44, height: 44, fontSize: '1.1rem' }}>
                           {(r.reviewerName || 'A').charAt(0)}
                        </div>
                        <div className="fw-bold text-main" style={{ fontFamily: 'Outfit', fontSize: '1.05rem' }}>{r.reviewerName || 'Anonymous'}</div>
                     </div>
                     <div className="d-flex gap-1">
                        {[1, 2, 3, 4, 5].map(s => (
                           <i key={s} className={`bi bi-star${s <= r.rating ? '-fill' : ''} text-warning`} style={{ fontSize: '0.9rem' }} />
                        ))}
                     </div>
                  </div>
                  <div style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-sub)' }}>"{r.comment}"</div>
               </div>
            ))}
         </div>

         {user?.role === 'STUDENT' && (
            alreadyReviewed ? (
               <div className="p-4 rounded-4 text-center" style={{ background: 'var(--primary-light)', border: '1px solid var(--primary)' }}>
                  <i className="bi bi-check-circle-fill text-success me-2" />
                  <span className="fw-semibold" style={{ color: 'var(--primary)' }}>You have already reviewed this property.</span>
               </div>
            ) : canReview === false ? (
               <div className="p-4 rounded-4 d-flex align-items-start gap-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)' }}>
                  <i className="bi bi-info-circle-fill text-primary mt-1" style={{ fontSize: '1.2rem', flexShrink: 0 }} />
                  <div>
                     <div className="fw-bold mb-1">Reviews require a confirmed booking</div>
                     <div className="text-muted small">You can write a review after your booking for this property is approved by the landlord.</div>
                  </div>
               </div>
            ) : canReview === true ? (
               <div className="p-4 p-md-5 rounded-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-md)' }}>
                  <h4 className="fw-bold mb-4" style={{ fontFamily: 'Outfit' }}>Write a Review</h4>
                  <form onSubmit={handleSubmit}>
                     <div className="mb-4">
                        <label className="form-label small fw-bold text-muted text-uppercase tracking-wide">Your Rating</label>
                        <div className="d-flex gap-2">
                           {[1, 2, 3, 4, 5].map(s => (
                              <button type="button" key={s}
                                 onClick={() => setForm(p => ({ ...p, rating: s }))}
                                 className="btn p-0 border-0"
                                 style={{ fontSize: '2rem', color: s <= form.rating ? '#f59e0b' : '#e2e8f0', transition: 'color 0.2s, transform 0.1s' }}
                                 onMouseOver={e => e.currentTarget.style.transform = 'scale(1.1)'}
                                 onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}>
                                 <i className={`bi bi-star${s <= form.rating ? '-fill' : ''}`} />
                              </button>
                           ))}
                        </div>
                     </div>
                     <div className="mb-4">
                        <label className="form-label small fw-bold text-muted text-uppercase tracking-wide">Comment</label>
                        <textarea className="form-control" rows={4}
                           placeholder="Share your honest experience with this property..."
                           value={form.comment}
                           onChange={e => {
                              if (e.target.value.length <= 500) setForm(p => ({ ...p, comment: e.target.value }))
                           }}
                           style={{ padding: '1rem', borderRadius: '12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-light)' }}
                           required />
                        <div className="text-muted small text-end mt-2 fw-medium">{form.comment.length}/500 characters</div>
                     </div>
                     <button type="submit" className="btn btn-primary rounded-pill px-5 py-3 fw-bold w-100 w-md-auto shadow" disabled={submitting}>
                        {submitting ? <><span className="spinner-border spinner-border-sm me-2" />Submitting...</> : 'Post Review'}
                     </button>
                  </form>
               </div>
            ) : null
         )}
      </div>
   )
}

// ── Similar Properties sub-component ────────────────────────────
function SimilarProperties({ propertyId }) {
   const [similar, setSimilar] = useState([])

   useEffect(() => {
      propertyService.getSimilar(propertyId)
         .then(setSimilar)
         .catch(() => setSimilar([]))
   }, [propertyId])

   if (!similar.length) return null

   return (
      <div className="container py-5 mt-2">
         <h3 className="fw-bold text-main mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>
            Explore Similar Rentals
         </h3>
         <div className="row g-4">
            {similar.slice(0, 3).map(p => (
               <div className="col-sm-6 col-lg-4" key={p.id}>
                  <PropertyCard property={p} />
               </div>
            ))}
         </div>
      </div>
   )
}

// ── Expandable Description ───────────────────────────────────────
function ExpandableDescription({ text }) {
   const [expanded, setExpanded] = useState(false)
   const LIMIT = 450
   const isLong = text && text.length > LIMIT

   return (
      <div className="mb-5 pb-5 border-bottom">
         <h3 className="fw-bolder text-main mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>About this property</h3>
         <p className="text-main" style={{ fontSize: '1.1rem', lineHeight: 1.8, whiteSpace: 'pre-wrap', color: 'var(--text-sub)', fontWeight: 400 }}>
            {isLong && !expanded ? text.slice(0, LIMIT) + '...' : (text || 'No description provided.')}
         </p>
         {isLong && (
            <button className="btn text-primary fw-bolder p-0 mt-3 d-flex align-items-center gap-2 hover-lift" style={{ letterSpacing: '0.5px' }} onClick={() => setExpanded(e => !e)}>
               {expanded ? 'Show less' : 'Read more'} <i className={`bi bi-chevron-${expanded ? 'up' : 'down'} small`} />
            </button>
         )}
      </div>
   )
}

// ── Main Page ────────────────────────────────────────────────────
export default function PropertyDetailPage() {
   const { id } = useParams()
   const { user, isLandlord, isAdmin } = useAuth()
   const navigate = useNavigate()

   const [property, setProperty] = useState(null)
   const [loading, setLoading] = useState(true)
   const location = useLocation()
   const { isSaved: isSavedListing, toggle } = useFavorites()
   const [bookingForm, setBookingForm] = useState({ moveInDate: '', durationMonths: 12, message: '' })
   const [selectedRoomId, setSelectedRoomId] = useState(null)
   const [rooms, setRooms] = useState([])
   const [bookingLoading, setBookingLoading] = useState(false)
   const isSaved = isSavedListing(id)
   const [activeImg, setActiveImg] = useState(0)
   const [show360Modal, setShow360Modal] = useState(false)
   const [showAllPhotos, setShowAllPhotos] = useState(false)
   const thumbnailRef = React.useRef(null)
   const [showMsgModal, setShowMsgModal] = useState(false)
   const [msgText, setMsgText] = useState('')
   const [msgSending, setMsgSending] = useState(false)
   const [thread, setThread] = useState([])
   const landlordReplied = thread.some(m => m.senderId === property?.landlordId)
   const msgCount = landlordReplied ? 0 : thread.filter(m => m.senderId === user?.id).length
   const [collegeDistances, setCollegeDistances] = useState([])
   const viewRecordedRef = useRef(false)
   const [showReport, setShowReport] = useState(false)
   const isOwner = isLandlord() && property?.landlordId === user?.id
   const showStudentActions = !isLandlord() && !isAdmin()

   useEffect(() => {
      window.scrollTo(0, 0)
      propertyService.getProperty(id)
         .then(p => {
            setProperty(p)
            const list = p.rooms || []
            setRooms(list)
            const firstAvail = list.find(r => r.availabilityStatus === 'AVAILABLE')
            if (firstAvail) setSelectedRoomId(firstAvail.id)
         })
         .catch(err => { if (err.response?.status !== 404) notifyError(errorMessage(err, 'Could not load this listing')) })
         .finally(() => setLoading(false))
   }, [id])

   useEffect(() => {
      if (!property?.id || !user || viewRecordedRef.current) return
      if (user.role === 'LANDLORD' && property.landlordId === user.id) return
      if (user.role === 'ADMIN') return
      viewRecordedRef.current = true
      propertyService.recordView(property.id).catch(() => {})
   }, [property?.id, property?.landlordId, user])

   useEffect(() => {
      if (!property?.id) return
      propertyService.getCollegeDistances(property.id)
         .then(list => setCollegeDistances(list.slice(0, 5)))
         .catch(() => setCollegeDistances([]))
   }, [property?.id])

   useEffect(() => {
      if (!user || !property || user.role !== 'STUDENT') return
      findThread(property.landlordId, property.id).then(setThread).catch(() => {})
   }, [user, property])

   // After signing in, come back to this listing
   const goToLogin = () => navigate('/login', { state: { from: location } })

   const handleOpenMsg = () => {
      if (!user) return goToLogin()
      setShowMsgModal(true)
   }

   const MAX_INITIAL = 2

   const handleSendMsg = async () => {
      if (!msgText.trim()) return
      if (msgCount >= MAX_INITIAL) return
      setMsgSending(true)
      try {
         const sent = await sendMessage(property.landlordId, property.id, msgText.trim())
         setThread(prev => [...prev, sent])
         setMsgText('')
         notifySuccess('Message sent!')
      } catch (err) {
         notifyError(errorMessage(err, 'Failed to send message'))
      } finally { setMsgSending(false) }
   }

   const handleSave = () => (user ? toggle(property.id) : goToLogin())

   const handleDelete = async () => {
      if (!window.confirm('Delete this listing? This cannot be undone.')) return
      try {
         await propertyService.deleteProperty(property.id)
         notifySuccess('Listing deleted')
         navigate('/landlord/dashboard')
      } catch (err) { notifyError(errorMessage(err, 'Could not delete this listing')) }
   }

   const handleShare = () => {
      if (navigator.share) {
         navigator.share({ title: property.title, url: window.location.href }).catch(() => {}) // the user closed the share sheet
      } else {
         navigator.clipboard.writeText(window.location.href)
            .then(() => notifySuccess('Link copied to clipboard!'))
            .catch(() => notifyError('Could not copy link'))
      }
   }

   const handleBooking = async (e) => {
      e.preventDefault()
      if (!user) return goToLogin()
      if (!bookingForm.moveInDate) return notifyError('Please select a move-in date')
      if (bookingForm.moveInDate < daysFromToday(1)) return notifyError('The move-in date must be after today')
      if (rooms.length > 0 && !selectedRoomId) return notifyError('Please select a room')
      setBookingLoading(true)
      try {
         const payload = {
            propertyId: property.id,
            moveInDate: bookingForm.moveInDate,
            durationMonths: Number(bookingForm.durationMonths),
            message: bookingForm.message.trim() || undefined,
         }
         if (selectedRoomId) payload.roomId = selectedRoomId
         await createBooking(payload)
         notifySuccess('Lease request sent successfully!')
         setBookingForm({ moveInDate: '', durationMonths: 12, message: '' })
         navigate('/student/bookings')
      } catch (err) {
         notifyError(errorMessage(err, 'Booking failed. Please try again.'))
      } finally { setBookingLoading(false) }
   }

   const imageCount = (property?.images || []).filter(i => !i.is360).length

   useEffect(() => {
      if (imageCount <= 1) return
      const timer = setInterval(() => {
         setActiveImg(i => (i + 1) % imageCount)
      }, 4000)
      return () => clearInterval(timer)
   }, [imageCount, id])

   const selectedRoom = rooms.find(r => r.id === selectedRoomId)
   const displayRent = selectedRoom?.effectiveRent ?? selectedRoom?.rentAmount ?? property?.pricePerMonth

   if (loading) return (
      <div className="spinner-overlay">
         <div className="spinner-rh" />
      </div>
   )
   if (!property) return (
      <div className="container py-5 text-center mt-5">
         <div className="mx-auto rounded-circle bg-light d-flex align-items-center justify-content-center mb-4" style={{ width: 100, height: 100 }}>
            <i className="bi bi-house-x text-muted" style={{ fontSize: '3rem' }} />
         </div>
         <h3 style={{ fontFamily: 'Outfit', color: 'var(--secondary)', fontWeight: 800 }}>Property Unavailable</h3>
         <p className="text-muted mb-4">This listing has been removed or does not exist.</p>
         <button className="btn btn-primary rounded-pill px-5 py-3 fw-bold shadow-sm" onClick={() => navigate('/search')}>
            <i className="bi bi-arrow-left me-2" /> Return to Search
         </button>
      </div>
   )

   const normalImages = (property.images || []).filter(i => !i.is360)

   const goPrevImage = () => setActiveImg(i => (i - 1 + normalImages.length) % normalImages.length)
   const goNextImage = () => setActiveImg(i => (i + 1) % normalImages.length)
   const images360 = (property.tours360 || []).map(t => ({ imageUrl: t.tourUrl, id: t.id }))
      .concat(property.images?.filter(i => i.is360) || [])



   const displayImg = normalImages.length > 0
      ? getFullImageUrl(normalImages[activeImg]?.imageUrl) || getFullImageUrl(normalImages[0]?.imageUrl)
      : NO_IMAGE

   return (
      <div style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
         {/* ── HERO GALLERY ── */}
         <div className="container pt-4 pb-4">
            <button className="btn-back" onClick={() => navigate(-1)} id="detail-back">
               <i className="bi bi-arrow-left" /> Back to Listings
            </button>

            <div className="row g-2 position-relative" style={{ height: 'min(60vh, 550px)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
               {/* Main image */}
               <div className="col-12 col-md-8 h-100 position-relative p-0 pe-md-1">
                  <img
                     key={displayImg} src={displayImg} onError={showFallbackImage}
                     className="w-100 h-100 object-fit-cover"
                     loading="lazy"
                     alt="Main"
                     
                  />
                  {normalImages.length > 1 && (
                     <>
                        <button type="button" className="btn btn-light rounded-circle position-absolute top-50 start-0 translate-middle-y ms-3 shadow"
                           style={{ zIndex: 5, width: 42, height: 42 }} onClick={goPrevImage} aria-label="Previous photo">
                           <i className="bi bi-chevron-left" />
                        </button>
                        <button type="button" className="btn btn-light rounded-circle position-absolute top-50 end-0 translate-middle-y me-3 shadow"
                           style={{ zIndex: 5, width: 42, height: 42 }} onClick={goNextImage} aria-label="Next photo">
                           <i className="bi bi-chevron-right" />
                        </button>
                        <div className="position-absolute bottom-0 start-50 translate-middle-x mb-3 px-3 py-1 rounded-pill text-white small fw-bold"
                           style={{ background: 'rgba(0,0,0,0.55)', zIndex: 5 }}>
                           {activeImg + 1} / {normalImages.length}
                        </div>
                     </>
                  )}
                  {/* Overlay tags */}
                  <div className="position-absolute top-0 start-0 p-4 d-flex gap-2">
                     <span className="badge px-3 py-2 rounded-pill shadow-sm text-white"
                        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.2)', fontSize: '0.8rem', fontWeight: 600 }}>
                        {property.landlordVerified && <><i className="bi bi-patch-check-fill text-success me-1" />Verified landlord · </>}{titleCase(property.propertyType)}
                     </span>
                     <span className="badge px-3 py-2 rounded-pill shadow-sm text-white"
                        style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))', fontSize: '0.8rem', fontWeight: 600 }}>
                        {property.totalRoomCount > 0
                           ? `${property.availableRoomCount || 0} of ${property.totalRoomCount} rooms · ${getListingStatusLabel(property.status)}`
                           : getListingStatusLabel(property.status)}
                     </span>
                  </div>

                  {/* Play Button */}
                  {images360.length > 0 && (
                     <div className="position-absolute top-50 start-50 translate-middle text-center">
                        <button className="btn rounded-circle text-white shadow-lg d-flex align-items-center justify-content-center mx-auto"
                           style={{ width: 84, height: 84, background: 'var(--primary)', border: '4px solid rgba(255,255,255,0.3)', transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                           onMouseOver={e => e.currentTarget.style.transform = 'scale(1.1) translateY(-4px)'}
                           onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                           onClick={() => setShow360Modal(true)}>
                           <i className="bi bi-play-fill" style={{ fontSize: '3.5rem', marginLeft: '6px' }} />
                        </button>
                        <div className="mt-3 badge text-white px-4 py-2 rounded-pill shadow-sm" style={{ fontSize: '0.9rem', background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(8px)', fontWeight: 600 }}>
                           <i className="bi bi-badge-vr me-2" /> Immersive Walkthrough
                        </div>
                     </div>
                  )}

                  {normalImages.length > 1 && (
                     <div className="position-absolute bottom-0 end-0 p-4 d-md-none">
                        <button
                           className="btn btn-light rounded-pill px-4 py-2 fw-bold shadow-sm"
                           style={{ fontSize: '0.9rem' }}
                           onClick={() => { setShowAllPhotos(true); setTimeout(() => thumbnailRef.current?.scrollIntoView({ behavior: 'smooth' }), 100) }}
                        >
                           <i className="bi bi-images me-2" /> Show all photos
                        </button>
                     </div>
                  )}
               </div>

               {/* Right side stacked images */}
               <div className="col-12 col-md-4 h-100 d-none d-md-flex flex-column p-0 ps-md-1">
                  <div className="h-50 pb-1 w-100 position-relative overflow-hidden"
                     onClick={() => normalImages.length > 1 && setActiveImg(1)}>
                     <img src={normalImages.length > 1 ? getFullImageUrl(normalImages[1].imageUrl) : NO_IMAGE} onError={showFallbackImage}
                        className="w-100 h-100 object-fit-cover"
                        style={{ cursor: normalImages.length > 1 ? 'pointer' : 'default', transition: 'transform 0.5s' }}
                        onMouseOver={e => { if (normalImages.length > 1) e.target.style.transform = 'scale(1.05)' }}
                        onMouseOut={e => e.target.style.transform = 'scale(1)'} alt="Side 1" />
                  </div>
                  <div className="h-50 pt-1 w-100 position-relative overflow-hidden"
                     onClick={() => normalImages.length > 2 && setActiveImg(2)}>
                     <img src={normalImages.length > 2 ? getFullImageUrl(normalImages[2].imageUrl) : NO_IMAGE} onError={showFallbackImage}
                        className="w-100 h-100 object-fit-cover"
                        style={{ cursor: normalImages.length > 2 ? 'pointer' : 'default', transition: 'transform 0.5s' }}
                        onMouseOver={e => { if (normalImages.length > 2) e.target.style.transform = 'scale(1.05)' }}
                        onMouseOut={e => e.target.style.transform = 'scale(1)'} alt="Side 2" />
                     {normalImages.length > 3 && (
                        <div className="position-absolute bottom-0 end-0 p-4">
                           <button
                              className="btn btn-light rounded-pill px-4 py-2 fw-bold shadow-sm"
                              style={{ fontSize: '0.9rem' }}
                              onClick={() => { setShowAllPhotos(true); setTimeout(() => thumbnailRef.current?.scrollIntoView({ behavior: 'smooth' }), 100) }}
                           >
                              <i className="bi bi-images me-2" /> +{normalImages.length - 3} photos
                           </button>
                        </div>
                     )}
                  </div>
               </div>
            </div>

            {/* Thumbnail strip — shown on mobile or when "Show all photos" is clicked */}
            {(showAllPhotos || normalImages.length > 3) && (
               <div ref={thumbnailRef} className="d-flex gap-2 mt-3 overflow-auto pb-2 px-1">
                  {normalImages.map((img, i) => (
                     <img
                        key={i}
                        src={getFullImageUrl(img.imageUrl)}
                        className="rounded-3 object-fit-cover flex-shrink-0 shadow-sm"
                        style={{ width: 90, height: 64, cursor: 'pointer', border: activeImg === i ? '2px solid var(--primary)' : '2px solid transparent', opacity: activeImg === i ? 1 : 0.6, transition: 'all 0.2s' }}
                        loading="lazy"
                        alt={`Thumb ${i + 1}`}
                        onClick={() => setActiveImg(i)}
                     />
                  ))}
               </div>
            )}
         </div>

         <div className="container pb-5">
            <div className="row gx-lg-5 gy-5">
               {/* ── LEFT COLUMN ── */}
               <div className="col-lg-7 col-xl-8">
                  {/* Title block */}
                  <div className="mb-5 pb-5 border-bottom">
                     <h1 className="fw-bolder text-main mb-3" style={{ fontFamily: 'Outfit', fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', letterSpacing: '-1.5px', lineHeight: 1.1 }}>
                        {property.title}
                     </h1>
                     <div className="text-muted fw-medium d-flex align-items-center gap-2 mb-4" style={{ fontSize: '1.1rem' }}>
                        <i className="bi bi-geo-alt-fill text-primary" style={{ fontSize: '1.2rem' }} />
                        {[property.address, property.district, property.city].filter(Boolean).join(', ')}
                     </div>

                     {/* Premium Info Strip */}
                     <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem 2.5rem', padding: '1.25rem 1.5rem', background: 'var(--bg-elevated)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-subtle)' }}>
                        {property.areaSqFt && (
                           <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div style={{ width: 40, height: 40, borderRadius: 'var(--r-md)', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}><i className="bi bi-rulers" /></div>
                              <div>
                                 <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)' }}>Living Area</div>
                                 <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.2rem', color: 'var(--text-main)' }}>{property.areaSqFt} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>sq ft</span></div>
                              </div>
                           </div>
                        )}
                        {property.bedrooms != null && (
                           <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div style={{ width: 40, height: 40, borderRadius: 'var(--r-md)', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}><i className="bi bi-moon-stars" /></div>
                              <div>
                                 <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)' }}>Bedrooms</div>
                                 <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.2rem', color: 'var(--text-main)' }}>{property.bedrooms}</div>
                              </div>
                           </div>
                        )}
                        {(property.bathrooms ?? property.bathroomCount) != null && (
                           <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div style={{ width: 40, height: 40, borderRadius: 'var(--r-md)', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}><i className="bi bi-droplet" /></div>
                              <div>
                                 <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)' }}>Bathrooms</div>
                                 <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.2rem', color: 'var(--text-main)' }}>{property.bathrooms ?? property.bathroomCount}</div>
                              </div>
                           </div>
                        )}
                     </div>
                  </div>

                  {/* Description */}
                  <ExpandableDescription text={property.description} />

                  <div className="mb-5 pb-5 border-bottom">
                     <h3 className="fw-bolder text-main mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>Renting terms</h3>
                     <dl className="row mb-0" style={{ fontSize: '1.02rem' }}>
                        <dt className="col-5 col-sm-4 fw-medium text-muted">Security deposit</dt>
                        <dd className="col-7 col-sm-8">{Number(property.securityDeposit) > 0 ? rupees(property.securityDeposit) : 'None'}</dd>
                        <dt className="col-5 col-sm-4 fw-medium text-muted">Furnishing</dt>
                        <dd className="col-7 col-sm-8">{titleCase(property.furnishingStatus) || 'Not given'}</dd>
                        <dt className="col-5 col-sm-4 fw-medium text-muted">Who can rent</dt>
                        <dd className="col-7 col-sm-8">{GENDER_PREFERENCES.find(([v]) => v === property.genderPreference)?.[1] || 'Open to all'}</dd>
                        {property.rules && <>
                           <dt className="col-5 col-sm-4 fw-medium text-muted">House rules</dt>
                           <dd className="col-7 col-sm-8" style={{ whiteSpace: 'pre-line' }}>{property.rules}</dd>
                        </>}
                     </dl>
                  </div>
                  <div className="mb-5 pb-5 border-bottom">
                     <h3 className="fw-bolder text-main mb-3" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>360° virtual tour</h3>
                     {images360.length > 0 ? (
                        <button className="btn-rh btn-rh-primary px-4" onClick={() => setShow360Modal(true)}><i className="bi bi-badge-vr me-2" />Start the tour</button>
                     ) : <p className="text-muted mb-0">No 360° tour has been added for this listing.</p>}
                  </div>
                  {/* Amenities */}
                  <div className="mb-5 pb-5 border-bottom">
                     <h3 className="fw-bolder text-main mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>
                        What this place offers
                     </h3>
                     {property.amenities?.length > 0 ? (
                        <div className="row g-4">
                           {property.amenities.map((am, i) => (
                              <div className="col-12 col-sm-6 d-flex align-items-center gap-4" key={i}>
                                 <div className="rounded-circle d-flex align-items-center justify-content-center shadow-sm flex-shrink-0"
                                    style={{ width: 48, height: 48, background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-main)' }}>
                                    <i className={`bi ${getAmenityIcon(am)} fs-5`} />
                                 </div>
                                 <span className="fw-medium text-main flex-grow-1" style={{ fontSize: '1.1rem' }}>{am}</span>
                              </div>
                           ))}
                        </div>
                     ) : (
                        <p className="text-muted fst-italic">No amenities specified for this property.</p>
                     )}
                  </div>

                  {/* Map */}
                  {property.latitude != null && property.longitude != null && (
                     <div className="mb-5 pb-5 border-bottom">
                        <h3 className="fw-bolder text-main mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>
                           Neighborhood Overview
                        </h3>
                        <p className="text-muted mb-4" style={{ fontSize: '1.05rem' }}>{addressLine(property.address, property.city)}</p>
                        <div className="position-relative">
                           <RentHubMap
                              center={[property.latitude, property.longitude]}
                              zoom={15}
                              height={400}
                              markerPosition={[property.latitude, property.longitude]}
                           />
                           <div className="position-absolute bottom-0 start-0 m-4 px-4 py-3 rounded-pill shadow-lg text-main fw-bold"
                              style={{ zIndex: 500, background: 'var(--bg-surface)', border: '1px solid var(--border-light)' }}>
                              <i className="bi bi-geo-alt-fill me-2 text-primary" /> {addressLine(property.address, property.city)}
                           </div>
                        </div>
                     </div>
                  )}

                  {property.videos?.length > 0 && (
                     <div className="mb-5 pb-5 border-bottom">
                        <h3 className="fw-bolder text-main mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem' }}>Property video</h3>
                        <video src={getFullImageUrl(property.videos[0].videoUrl)} controls className="w-100 rounded-4 shadow-sm" style={{ maxHeight: 400 }} />
                     </div>
                  )}

                  {collegeDistances.length > 0 && (
                     <div className="mb-5 pb-5 border-bottom">
                        <h3 className="fw-bolder text-main mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem' }}>Distance from colleges</h3>
                        <div className="row g-3">
                           {collegeDistances.map(c => (
                              <div className="col-md-6" key={c.collegeId}>
                                 <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--r-lg)', padding: '0.85rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                       <div className="fw-bold">{c.collegeName}</div>
                                       <small className="text-muted">{c.city}</small>
                                    </div>
                                    <div className="text-end">
                                       <div className="fw-bold text-primary">{c.distanceKm?.toFixed(1)} km away</div>
                                       {c.distanceKm <= 5 && c.estimatedWalkMinutes != null && (
                                          <small className="text-muted">about {c.estimatedWalkMinutes} min walk</small>
                                       )}
                                    </div>
                                 </div>
                              </div>
                           ))}
                        </div>
                     </div>
                  )}

                  {rooms.length > 0 && (
                     <div className="mb-5 pb-5 border-bottom">
                        <h3 className="fw-bolder text-main mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem' }}>Rooms in this listing</h3>
                        <RoomPicker rooms={rooms} selectedId={selectedRoomId} onSelect={setSelectedRoomId} />
                     </div>
                  )}

                  <div className="mb-5 pb-5 border-bottom">
                     <p className="text-muted mb-0">Choose any date from tomorrow onwards as your move-in date. The landlord confirms it when approving your request.</p>
                  </div>

                  <ReviewSection propertyId={id} />
               </div>

               {/* ── RIGHT SIDEBAR ── */}
               <div className="col-lg-5 col-xl-4 position-relative">
                  <div className="sticky-top" style={{ top: 120, zIndex: 10 }}>

                     {isAdmin() && (
                        <div className="alert border-0 rounded-4 mb-4 py-3 px-4" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
                           <i className="bi bi-shield-lock-fill me-2" />
                           <strong>Admin view</strong> — moderation only. Booking, messaging, and save actions are hidden.
                        </div>
                     )}

                     {/* Modern White Glassmorphic Request Card */}
                     <div className="card p-4 p-xl-5 shadow-xl border-0 mb-4" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)', border: '1px solid var(--border-light)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)' }}>
                        {/* Price */}
                        <div className="d-flex flex-wrap align-items-baseline gap-2 mb-4">
                           <span className="fw-bolder text-main" style={{ fontFamily: 'Outfit', fontSize: '2.5rem', letterSpacing: '-1px', whiteSpace: 'nowrap' }}>
                              Rs. {Number(displayRent || property.pricePerMonth).toLocaleString()}
                           </span>
                           <span className="text-muted fw-medium" style={{ fontSize: '1.1rem' }}>/ month{selectedRoom ? ` · ${selectedRoom.roomLabel}` : ''}</span>
                        </div>

                        {/* Booking form fields */}
                        {showStudentActions && (
                           <>
                              {rooms.length > 0 && (
                                 <div className="mb-3">
                                    <label className="text-muted fw-bolder text-uppercase d-block mb-2" style={{ fontSize: '0.65rem', letterSpacing: '1px' }}>Select room</label>
                                    <RoomPicker rooms={rooms} selectedId={selectedRoomId} onSelect={setSelectedRoomId} />
                                 </div>
                              )}
                              <div style={{ borderRadius: 'var(--r-lg)', marginBottom: '1rem', padding: '0.85rem 1rem', border: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)' }}>
                                 <div className="pb-3 mb-3 border-bottom" style={{ borderColor: '#e2e8f0' }}>
                                    <label className="text-muted fw-bolder text-uppercase d-block mb-2 ps-1" style={{ fontSize: '0.65rem', letterSpacing: '1px' }}>Lease start date</label>
                                    <input
                                       type="date"
                                       className="bg-transparent border-0 text-main w-100 p-0 ps-1 fw-bold"
                                       min={daysFromToday(1)}
                                       aria-label="Lease start date"
                                       value={bookingForm.moveInDate}
                                       onChange={e => setBookingForm(p => ({ ...p, moveInDate: e.target.value }))}
                                       style={{ outline: 'none', boxShadow: 'none', fontSize: '1rem', fontFamily: 'Outfit' }}
                                    />
                                 </div>
                                 <div className="pb-1">
                                    <label className="text-muted fw-bolder text-uppercase d-block mb-2 ps-1" style={{ fontSize: '0.65rem', letterSpacing: '1px' }}>Lease length (months)</label>
                                    <select
                                       className="bg-transparent border-0 text-main w-100 p-0 ps-1 fw-bold form-select form-select-sm"
                                       value={bookingForm.durationMonths}
                                       onChange={e => setBookingForm(p => ({ ...p, durationMonths: Number(e.target.value) }))}
                                       style={{ outline: 'none', boxShadow: 'none', fontSize: '1rem', fontFamily: 'Outfit', backgroundPosition: 'right 0 center' }}
                                    >
                                       {[1, 3, 6, 9, 12, 18, 24].map(m => (
                                          <option key={m} value={m}>{m} month{m === 1 ? '' : 's'}</option>
                                       ))}
                                    </select>
                                 </div>
                              </div>
                              <label className="form-label small fw-bold text-muted" htmlFor="booking-message">Message to the landlord (optional)</label>
                              <textarea id="booking-message" className="form-control mb-3" rows={2} maxLength={500} value={bookingForm.message}
                                 onChange={e => setBookingForm(p => ({ ...p, message: e.target.value }))} placeholder="Introduce yourself in a line or two" />
                           </>
                        )}

                        {showStudentActions && (
                           <button
                              className="btn w-100 fw-bolder text-white py-3 rounded-pill mb-4 shadow"
                              style={{ background: 'linear-gradient(to right, var(--primary), var(--primary-dark))', fontSize: '1.1rem', letterSpacing: '0.5px', transition: 'transform 0.2s', border: 'none' }}
                              onMouseOver={e => e.currentTarget.style.transform = 'scale(1.02)'}
                              onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                              onClick={handleBooking}
                              disabled={bookingLoading || property.status === 'FULLY_BOOKED' || (rooms.length > 0 && (property.availableRoomCount || 0) < 1)}
                           >
                              {bookingLoading
                                 ? <><span className="spinner-border spinner-border-sm me-2" /> Processing...</>
                                 : property.status === 'FULLY_BOOKED' || (rooms.length > 0 && (property.availableRoomCount || 0) < 1)
                                    ? 'Currently Unavailable'
                                    : 'Request to Lease'}
                           </button>
                        )}

                        <div className="text-center text-muted small fw-medium mb-4 d-flex align-items-center justify-content-center gap-1">
                           <i className="bi bi-info-circle" /> Lease requests are subject to approval.
                        </div>

                        {/* Landlord block */}
                        <div className="d-flex align-items-center justify-content-between pt-4 border-top" style={{ borderColor: 'var(--border-light)' }}>
                           <div className="d-flex align-items-center gap-3">
                              <div className="rounded-circle text-white d-flex align-items-center justify-content-center fw-bold shadow-sm"
                                 style={{ width: 44, height: 44, fontSize: '1.1rem', background: 'var(--primary)' }}>
                                 {(property.landlordName || 'L').charAt(0)}
                              </div>
                              <div>
                                 <div className="fw-bolder text-main" style={{ fontFamily: 'Outfit', fontSize: '1.05rem' }}>Listed by {user ? <Link to={`/users/${property.landlordId}/profile`}>{property.landlordName}</Link> : property.landlordName}</div>
                                 {property.landlordPhone && <div className="small"><i className="bi bi-telephone me-1" />{property.landlordPhone}</div>}
                                 <div className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                                    <i className={`bi ${property.landlordVerified ? 'bi-shield-fill-check text-success' : 'bi-shield'}`} /> {property.landlordVerified ? 'Verified landlord' : 'Not verified yet'}
                                 </div>
                              </div>
                           </div>
                           {showStudentActions && (
                              <button
                                 id="btn-message-landlord"
                                 className="btn btn-light rounded-circle shadow-sm border d-flex align-items-center justify-content-center p-0 hover-lift"
                                 style={{ width: 44, height: 44, color: 'var(--primary)', borderColor: 'var(--border-light)', flexShrink: 0 }}
                                 title="Message landlord"
                                 onClick={handleOpenMsg}
                              >
                                 <i className="bi bi-chat-left-dots-fill" />
                              </button>
                           )}
                        </div>
                     </div>

                     {/* Out-of-card Actions */}
                     <div className="d-flex gap-3 justify-content-center">
                        {showStudentActions && (
                           <button
                              className="btn rounded-pill fw-bold py-3 flex-grow-1 border shadow-sm d-flex align-items-center justify-content-center gap-2 hover-lift"
                              style={{ background: 'var(--bg-surface)', color: isSaved ? 'var(--danger)' : 'var(--text-main)', borderColor: isSaved ? 'var(--danger)' : 'var(--border-light)', transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                              onClick={handleSave}
                           >
                              <i className={`bi ${isSaved ? 'bi-heart-fill' : 'bi-heart'}`} style={{ color: isSaved ? 'var(--danger)' : 'var(--text-muted)' }} />
                              {isSaved ? 'Saved' : 'Save'}
                           </button>
                        )}
                        {isOwner && (
                           <button
                              className="btn rounded-pill fw-bold py-3 flex-grow-1 border shadow-sm d-flex align-items-center justify-content-center gap-2 hover-lift"
                              style={{ background: 'var(--bg-surface)', color: 'var(--primary)', borderColor: 'var(--primary)' }}
                              onClick={() => navigate(`/landlord/properties/${property.id}/edit`)}
                           >
                              <i className="bi bi-pencil-square" /> Edit Listing
                           </button>
                        )}
                        {isOwner && (
                           <button className="btn btn-outline-danger rounded-pill fw-bold py-3 flex-grow-1" onClick={handleDelete}>
                              <i className="bi bi-trash me-2" />Delete
                           </button>
                        )}
                        {showStudentActions && (
                           <button
                              className="btn rounded-pill fw-bold py-3 flex-grow-1 border shadow-sm d-flex align-items-center justify-content-center gap-2 hover-lift"
                              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-light)', color: 'var(--text-main)' }}
                              onClick={handleShare}
                           >
                              <i className="bi bi-box-arrow-up text-muted" /> Share
                           </button>
                        )}
                        {showStudentActions && user && !isOwner && (
                           <button
                              className="btn rounded-pill fw-bold py-3 flex-grow-1 border shadow-sm d-flex align-items-center justify-content-center gap-2"
                              style={{ background: 'var(--bg-surface)', borderColor: 'var(--danger)', color: 'var(--danger)' }}
                              onClick={() => setShowReport(true)}
                           >
                              <i className="bi bi-flag-fill" /> Report
                           </button>
                        )}
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* ── SIMILAR PROPERTIES ── */}
         <div style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', paddingBottom: '3rem' }}>
            <SimilarProperties propertyId={id} />
         </div>

         {/* ── DM MESSAGE MODAL (Instagram-style) ── */}
         {showMsgModal && (
            <div
               className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
               style={{ background: 'rgba(10,15,30,0.65)', zIndex: 1060, backdropFilter: 'blur(6px)' }}
               onClick={e => e.target === e.currentTarget && setShowMsgModal(false)}
            >
               <div
                  className="bg-white rounded-4 shadow-lg p-0 overflow-hidden animate-fade-up"
                  style={{ width: '100%', maxWidth: 420, border: '1px solid var(--border-light)' }}
               >
                  {/* Modal header */}
                  <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom" style={{ borderColor: 'var(--border-light)' }}>
                     <div className="d-flex align-items-center gap-3">
                        <div className="rounded-circle text-white d-flex align-items-center justify-content-center fw-bold shadow-sm"
                           style={{ width: 38, height: 38, fontSize: '0.95rem', background: 'var(--primary)', flexShrink: 0 }}>
                           {(property.landlordName || 'L').charAt(0)}
                        </div>
                        <div>
                           <div className="fw-bold" style={{ fontFamily: 'Outfit', fontSize: '1rem', color: 'var(--secondary)' }}>
                              {property.landlordName || 'Landlord'}
                           </div>
                           <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                              <i className="bi bi-building me-1" />{property.title}
                           </div>
                        </div>
                     </div>
                     <button className="btn btn-link text-muted p-1" style={{ lineHeight: 1 }} onClick={() => setShowMsgModal(false)}>
                        <i className="bi bi-x-lg" style={{ fontSize: '1.1rem' }} />
                     </button>
                  </div>

                  {/* Cap warning banner */}
                  {msgCount === 0 && !landlordReplied && (
                     <div className="px-4 pt-4 pb-2">
                        <div className="rounded-3 p-3 d-flex gap-2 align-items-start" style={{ background: '#f0f4ff', border: '1px solid #c7d7ff' }}>
                           <i className="bi bi-shield-lock-fill mt-1" style={{ color: 'var(--primary)', flexShrink: 0 }} />
                           <div style={{ fontSize: '0.83rem', color: 'var(--secondary)', lineHeight: 1.5 }}>
                              <strong>Message request</strong> — You can send up to <strong>2 messages</strong> before the landlord responds. Keep it brief and respectful.
                           </div>
                        </div>
                     </div>
                  )}

                  {msgCount >= MAX_INITIAL ? (
                     <div className="px-4 py-5 text-center">
                        <i className="bi bi-hourglass-split fs-1 mb-3" style={{ color: 'var(--primary)' }} />
                        <div className="fw-bold mb-2" style={{ fontFamily: 'Outfit', fontSize: '1.05rem' }}>Waiting for a reply</div>
                        <div className="text-muted" style={{ fontSize: '0.9rem' }}>
                           You've reached the 2-message limit. The landlord must respond before you can send more.
                        </div>
                        <button className="btn btn-primary rounded-pill px-4 py-2 mt-4 fw-bold shadow-sm" onClick={() => { setShowMsgModal(false); navigate('/messages') }}>
                           <i className="bi bi-chat-dots me-2" />View in Messages
                        </button>
                     </div>
                  ) : (
                     <div className="px-4 pb-4 pt-3">
                        {/* Progress dots */}
                        {!landlordReplied && <div className="d-flex gap-2 align-items-center mb-3">
                           {[0, 1].map(i => (
                              <div key={i} className="rounded-pill flex-grow-1" style={{ height: 4, background: i < msgCount ? 'var(--primary)' : 'var(--border-light)', transition: 'background 0.3s' }} />
                           ))}
                           <span className="text-muted ms-1" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{msgCount}/2 sent</span>
                        </div>}

                        <textarea
                           className="form-control rounded-3 border shadow-none mb-3"
                           rows={3}
                           placeholder={msgCount === 0 ? 'Hi! I\'m interested in this property…' : 'One more message before the landlord replies…'}
                           value={msgText}
                           onChange={e => setMsgText(e.target.value)}
                           maxLength={300}
                           style={{ resize: 'none', fontSize: '0.95rem', borderColor: 'var(--border-light)', background: '#f8fafc' }}
                           onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSendMsg() }}
                        />
                        <div className="d-flex justify-content-between align-items-center">
                           <span className="text-muted" style={{ fontSize: '0.78rem' }}>{msgText.length}/300 · Ctrl+Enter to send</span>
                           <button
                              id="btn-send-message"
                              className="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm d-flex align-items-center gap-2"
                              onClick={handleSendMsg}
                              disabled={msgSending || !msgText.trim()}
                           >
                              {msgSending
                                 ? <span className="spinner-border spinner-border-sm" />
                                 : <><i className="bi bi-send-fill" /> Send</>}
                           </button>
                        </div>
                     </div>
                  )}
               </div>
            </div>
         )}

         {/* ── IMMERSIVE 360 MODAL (portal-style fullscreen) ── */}
         <Viewer360
            images={images360}
            isOpen={show360Modal}
            onClose={() => setShow360Modal(false)}
         />

         {showReport && property && (
            <ReportModal propertyId={property.id} propertyTitle={property.title} onClose={() => setShowReport(false)} />
         )}
      </div>
   )
}