import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '@/modules/auth/context/AuthContext'
import Viewer360 from '@/modules/property/components/Viewer360'
import PropertyCard from '@/modules/property/components/PropertyCard'
import api, { getFullImageUrl } from '@/api/axios'


import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { MapContainer, TileLayer, Marker } from 'react-leaflet'
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

// Fix default Leaflet marker icon issues in React
L.Marker.prototype.options.icon = L.icon({ iconUrl: icon, shadowUrl: iconShadow })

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

   useEffect(() => {
      api.get(`/reviews/property/${propertyId}`)
         .then(res => {
            const data = res.data.data || res.data
            // response shape: { reviews: [], averageRating: N }
            if (data && Array.isArray(data.reviews)) {
               setReviews(data.reviews)
            } else {
               setReviews(data.content || (Array.isArray(data) ? data : []))
            }
         })
         .catch(() => { })
         .finally(() => setRevLoading(false))
   }, [propertyId])

   const safeReviews = Array.isArray(reviews) ? reviews : []
   const avgRating = safeReviews.length
      ? (safeReviews.reduce((s, r) => s + r.rating, 0) / safeReviews.length).toFixed(1)
      : null

   const handleSubmit = async (e) => {
      e.preventDefault()
      if (form.rating < 1) return toast.error('Please select at least 1 star')
      if (!form.comment.trim()) return toast.error('Please write a comment')
      setSubmitting(true)
      try {
         const res = await api.post('/reviews', { propertyId: Number(propertyId), ...form })
         setReviews(prev => [res.data.data, ...prev])
         setForm({ rating: 0, comment: '' })
         toast.success('Review submitted!')
      } catch (err) {
         toast.error(err.response?.data?.message || 'Failed to submit review')
      } finally { setSubmitting(false) }
   }

   if (revLoading) return <div className="text-muted py-3">Loading reviews...</div>

   return (
      <div className="mb-5 pb-5 border-bottom">
         {/* Header with avg rating */}
         <div className="d-flex flex-wrap align-items-center gap-4 mb-4">
            <h3 className="fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>
               Reviews
            </h3>
            {avgRating && (
               <div className="d-flex align-items-center gap-2 px-3 py-2 rounded-pill shadow-sm"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)' }}>
                  <span className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.25rem' }}>{avgRating}</span>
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
            <div className="p-5 text-center rounded-4 border border-dashed mb-4" style={{ background: 'rgba(0,0,0,0.01)', borderColor: 'var(--border-light)' }}>
               <i className="bi bi-chat-square-heart text-muted mb-3 d-block" style={{ fontSize: '2.5rem' }} />
               <p className="text-muted fw-medium mb-0">No reviews yet. Be the first to share your experience!</p>
            </div>
         )}

         {/* Review list */}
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
                        <div>
                           <div className="fw-bold text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.05rem' }}>{r.reviewerName || 'Anonymous'}</div>
                        </div>
                     </div>
                     <div className="d-flex gap-1">
                        {[1, 2, 3, 4, 5].map(s => (
                           <i key={s} className={`bi bi-star${s <= r.rating ? '-fill' : ''} text-warning`} style={{ fontSize: '0.9rem' }} />
                        ))}
                     </div>
                  </div>
                  <p className="text-dark mb-0" style={{ fontSize: '1rem', lineHeight: 1.6, color: '#334155' }}>"{r.comment}"</p>
               </div>
            ))}
         </div>

         {/* Submit review form — only for logged-in students */}
         {user?.role === 'STUDENT' && (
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
                        style={{ padding: '1rem', borderRadius: '12px', background: '#f8fafc', border: '1px solid #cbd5e1' }}
                        required />
                     <div className="text-muted small text-end mt-2 fw-medium">{form.comment.length}/500 characters</div>
                  </div>
                  <button type="submit" className="btn btn-primary rounded-pill px-5 py-3 fw-bold w-100 w-md-auto shadow" disabled={submitting}>
                     {submitting ? <><span className="spinner-border spinner-border-sm me-2" />Submitting...</> : 'Post Review'}
                  </button>
               </form>
            </div>
         )}
      </div>
   )
}

// ── Similar Properties sub-component ────────────────────────────
function SimilarProperties({ propertyId, type, city }) {
   const [similar, setSimilar] = useState([])

   useEffect(() => {
      api.get('/properties', { params: { type, city, size: 4 } })
         .then(res => setSimilar((res.data.data?.content || []).filter(p => p.id !== Number(propertyId))))
         .catch(() => { })
   }, [propertyId, type, city])

   if (!similar.length) return null

   return (
      <div className="container py-5 mt-2">
         <h3 className="fw-bold text-dark mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>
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
         <h3 className="fw-bolder text-dark mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>About this property</h3>
         <p className="text-dark" style={{ fontSize: '1.1rem', lineHeight: 1.8, whiteSpace: 'pre-wrap', color: '#334155', fontWeight: 400 }}>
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
   const { user, isLandlord } = useAuth()
   const navigate = useNavigate()

   const [property, setProperty] = useState(null)
   const [loading, setLoading] = useState(true)
   const [bookingForm, setBookingForm] = useState({ moveInDate: '', duration: '12 Months' })
   const [bookingLoading, setBookingLoading] = useState(false)
   const [isSaved, setIsSaved] = useState(false)
   const [activeImg, setActiveImg] = useState(0)
   const [show360Modal, setShow360Modal] = useState(false)
   const [showAllPhotos, setShowAllPhotos] = useState(false)
   const thumbnailRef = React.useRef(null)
   const [showMsgModal, setShowMsgModal] = useState(false)
   const [msgText, setMsgText] = useState('')
   const [msgSending, setMsgSending] = useState(false)
   const [msgCount, setMsgCount] = useState(0) // messages sent so far in this convo
   const isOwner = isLandlord() && property?.landlordId === user?.id

   useEffect(() => {
      window.scrollTo(0, 0)
      api.get(`/properties/${id}`)
         .then(res => setProperty(res.data.data))
         .catch(() => toast.error('Property not found'))
         .finally(() => setLoading(false))
   }, [id])

   // Fetch saved state once property is loaded and user is logged in
   useEffect(() => {
      if (!user || !id) return
      api.get(`/favorites/check/${id}`)
         .then(res => setIsSaved(res.data.data))
         .catch(() => { })
   }, [id, user])

   // Load how many messages student already sent to this landlord about this property
   useEffect(() => {
      if (!user || !property) return
      if (user.role !== 'STUDENT') return
      api.get('/messages/conversation', {
         params: { propertyId: property.id, otherUserId: property.landlordId }
      })
         .then(res => {
            const sent = (res.data.data || []).filter(m => m.senderId === user.id).length
            setMsgCount(sent)
         })
         .catch(() => { })
   }, [user, property])

   const handleOpenMsg = () => {
      if (!user) return navigate('/login')
      setShowMsgModal(true)
   }

   const MAX_INITIAL = 2

   const handleSendMsg = async () => {
      if (!msgText.trim()) return
      if (msgCount >= MAX_INITIAL) return
      setMsgSending(true)
      try {
         await api.post('/messages', {
            receiverId: property.landlordId,
            propertyId: property.id,
            content: msgText.trim(),
         })
         setMsgCount(prev => prev + 1)
         setMsgText('')
         toast.success('Message sent!')
         if (msgCount + 1 >= MAX_INITIAL) {
            setTimeout(() => { setShowMsgModal(false); navigate('/messages') }, 1200)
         }
      } catch (err) {
         toast.error(err.response?.data?.message || 'Failed to send message')
      } finally { setMsgSending(false) }
   }

   const handleSave = async () => {
      if (!user) return navigate('/login')
      try {
         const res = await api.post(`/favorites/toggle/${property.id}`)
         setIsSaved(res.data.data)
         toast.success(res.data.message)
      } catch { toast.error('Failed to save') }
   }

   const handleShare = () => {
      if (navigator.share) {
         navigator.share({ title: property.title, url: window.location.href })
      } else {
         navigator.clipboard.writeText(window.location.href)
            .then(() => toast.success('Link copied to clipboard!'))
            .catch(() => toast.error('Could not copy link'))
      }
   }

   const handleBooking = async (e) => {
      e.preventDefault()
      if (!user) return navigate('/login')
      if (!bookingForm.moveInDate) return toast.error('Please select a move-in date')
      setBookingLoading(true)
      try {
         await api.post('/bookings', {
            propertyId: property.id,
            moveInDate: bookingForm.moveInDate,
            message: `Requested Duration: ${bookingForm.duration}`,
         })
         toast.success('Lease request sent successfully!')
      } catch (err) {
         toast.error(err.response?.data?.message || 'Booking failed. Please try again.')
      } finally { setBookingLoading(false) }
   }

   if (loading) return (
      <div className="spinner-overlay" style={{ background: 'var(--bg-main)' }}>
         <div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} />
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

   const normalImages = property.images?.filter(i => !(i.is360 || i['360'])) || []
   const images360 = property.images?.filter(i => i.is360 || i['360']) || []



   const displayImg = normalImages.length > 0
      ? getFullImageUrl(normalImages[activeImg]?.imageUrl) || getFullImageUrl(normalImages[0]?.imageUrl)
      // ? normalImages[activeImg]?.imageUrl || normalImages[0]?.imageUrl
      : 'https://placehold.co/1200x800?text=No+Photo+Available'

   return (
      <div style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
         {/* ── HERO GALLERY ── */}
         <div className="container pt-4 pb-4">
            <button className="btn btn-light mb-3 rounded-pill fw-bold px-4 py-2 shadow-sm border" onClick={() => navigate(-1)} style={{ color: 'var(--text-main)' }}>
               <i className="bi bi-arrow-left me-2" /> Back to Listings
            </button>

            <div className="row g-2 position-relative" style={{ height: 'min(60vh, 550px)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
               {/* Main image */}
               <div className="col-12 col-md-8 h-100 position-relative p-0 pe-md-1">
                  <img
                     src={displayImg}
                     className="w-100 h-100 object-fit-cover"
                     loading="lazy"
                     alt="Main"
                     onError={e => { e.target.src = 'https://placehold.co/1200x800?text=Listing' }}
                  />
                  {/* Overlay tags */}
                  <div className="position-absolute top-0 start-0 p-4 d-flex gap-2">
                     <span className="badge px-3 py-2 rounded-pill shadow-sm text-white"
                        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.2)', fontSize: '0.8rem', fontWeight: 600 }}>
                        <i className="bi bi-patch-check-fill text-success me-1" /> VERIFIED {property.type}
                     </span>
                     {property.status === 'AVAILABLE' && (
                        <span className="badge px-3 py-2 rounded-pill shadow-sm text-white"
                           style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))', fontSize: '0.8rem', fontWeight: 600 }}>
                           AVAILABLE NOW
                        </span>
                     )}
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
                     <img src={normalImages.length > 1 ? getFullImageUrl(normalImages[1].imageUrl) : 'https://placehold.co/600x400?text=Listing'}
                        className="w-100 h-100 object-fit-cover"
                        style={{ cursor: normalImages.length > 1 ? 'pointer' : 'default', transition: 'transform 0.5s' }}
                        onMouseOver={e => { if (normalImages.length > 1) e.target.style.transform = 'scale(1.05)' }}
                        onMouseOut={e => e.target.style.transform = 'scale(1)'} alt="Side 1" />
                  </div>
                  <div className="h-50 pt-1 w-100 position-relative overflow-hidden"
                     onClick={() => normalImages.length > 2 && setActiveImg(2)}>
                     <img src={normalImages.length > 2 ? getFullImageUrl(normalImages[2].imageUrl) : 'https://placehold.co/600x400?text=Listing'}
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
                        // src={img.imageUrl}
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
            <div className="row g-5">
               {/* ── LEFT COLUMN ── */}
               <div className="col-lg-7 col-xl-8">
                  {/* Title block */}
                  <div className="mb-5 pb-5 border-bottom">
                     <h1 className="fw-bolder text-dark mb-3" style={{ fontFamily: 'Outfit', fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', letterSpacing: '-1.5px', lineHeight: 1.1 }}>
                        {property.title}
                     </h1>
                     <div className="text-muted fw-medium d-flex align-items-center gap-2 mb-4" style={{ fontSize: '1.1rem' }}>
                        <i className="bi bi-geo-alt-fill text-primary" style={{ fontSize: '1.2rem' }} />
                        {property.address}, {property.district}, {property.city}
                     </div>

                     {/* Premium Info Strip */}
                     <div className="d-flex flex-wrap gap-3 gap-md-5 py-4 px-4 bg-white rounded-4 shadow-sm border" style={{ borderColor: 'var(--border-light)' }}>
                        {property.areaSqFt && (
                           <div className="d-flex align-items-center gap-3">
                              <i className="bi bi-rulers text-primary p-3 bg-primary-light rounded-circle" style={{ fontSize: '1.5rem', background: 'var(--primary-light)' }} />
                              <div>
                                 <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Living Area</div>
                                 <div className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.4rem' }}>{property.areaSqFt} <span style={{ fontSize: '1rem', fontWeight: 500 }}>sq ft</span></div>
                              </div>
                           </div>
                        )}
                        {property.bedrooms != null && (
                           <div className="d-flex align-items-center gap-3">
                              <i className="bi bi-moon-stars text-primary p-3 bg-primary-light rounded-circle" style={{ fontSize: '1.5rem', background: 'var(--primary-light)' }} />
                              <div>
                                 <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Bedrooms</div>
                                 <div className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.4rem' }}>{property.bedrooms}</div>
                              </div>
                           </div>
                        )}
                        {property.bathrooms != null && (
                           <div className="d-flex align-items-center gap-3">
                              <i className="bi bi-droplet text-primary p-3 bg-primary-light rounded-circle" style={{ fontSize: '1.5rem', background: 'var(--primary-light)' }} />
                              <div>
                                 <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Bathrooms</div>
                                 <div className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.4rem' }}>{property.bathrooms}</div>
                              </div>
                           </div>
                        )}
                     </div>
                  </div>

                  {/* Description */}
                  <ExpandableDescription text={property.description} />

                  {/* Amenities */}
                  <div className="mb-5 pb-5 border-bottom">
                     <h3 className="fw-bolder text-dark mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>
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
                                 <span className="fw-medium text-dark flex-grow-1" style={{ fontSize: '1.1rem' }}>{am}</span>
                              </div>
                           ))}
                        </div>
                     ) : (
                        <p className="text-muted fst-italic">No amenities specified for this property.</p>
                     )}
                  </div>

                  {/* Map */}
                  {property.latitude && property.longitude && (
                     <div className="mb-5 pb-5 border-bottom">
                        <h3 className="fw-bolder text-dark mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.75rem', letterSpacing: '-0.5px' }}>
                           Neighborhood Overview
                        </h3>
                        <p className="text-muted mb-4" style={{ fontSize: '1.05rem' }}>{property.address}, {property.city}</p>
                        <div className="rounded-4 overflow-hidden position-relative shadow-sm" style={{ height: 400, border: '1px solid var(--border-light)' }}>
                           <MapContainer
                              center={[property.latitude, property.longitude]}
                              zoom={15} scrollWheelZoom={false}
                              style={{ height: '100%', width: '100%', zIndex: 0 }}
                              attributionControl={false}
                           >
                              <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
                              <Marker position={[property.latitude, property.longitude]} />
                           </MapContainer>
                           <div className="position-absolute bottom-0 start-0 m-4 px-4 py-3 rounded-pill shadow-lg text-dark fw-bold bg-white"
                              style={{ zIndex: 1, border: '1px solid var(--border-light)' }}>
                              <i className="bi bi-geo-alt-fill me-2 text-primary" /> {property.address}, {property.city}
                           </div>
                        </div>
                     </div>
                  )}

                  {/* Reviews — students only */}
                  {!isLandlord() && <ReviewSection propertyId={id} />}
               </div>

               {/* ── RIGHT SIDEBAR ── */}
               <div className="col-lg-5 col-xl-4 position-relative">
                  <div className="sticky-top" style={{ top: 120, zIndex: 10 }}>

                     {/* Modern White Glassmorphic Request Card */}
                     <div className="card p-4 p-xl-5 shadow-xl border-0 mb-4" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)', border: '1px solid var(--border-light)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)' }}>
                        {/* Price */}
                        <div className="d-flex align-items-baseline gap-2 mb-4">
                           <span className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '2.5rem', letterSpacing: '-1px' }}>
                              Rs. {Number(property.pricePerMonth).toLocaleString()}
                           </span>
                           <span className="text-muted fw-medium" style={{ fontSize: '1.1rem' }}>/ month</span>
                        </div>

                        {/* Booking form fields */}
                        {!isLandlord() && (
                           <div className="rounded-4 mb-4 p-3 border" style={{ background: '#f8fafc', borderColor: '#e2e8f0' }}>
                              <div className="pb-3 mb-3 border-bottom" style={{ borderColor: '#e2e8f0' }}>
                                 <label className="text-muted fw-bolder text-uppercase d-block mb-2 ps-1" style={{ fontSize: '0.65rem', letterSpacing: '1px' }}>Lease Start Date</label>
                                 <input
                                    type="date"
                                    className="bg-transparent border-0 text-dark w-100 p-0 ps-1 fw-bold"
                                    min={new Date().toISOString().split('T')[0]}
                                    value={bookingForm.moveInDate}
                                    onChange={e => setBookingForm(p => ({ ...p, moveInDate: e.target.value }))}
                                    style={{ outline: 'none', boxShadow: 'none', fontSize: '1rem', fontFamily: 'Outfit' }}
                                 />
                              </div>
                              <div className="pb-1">
                                 <label className="text-muted fw-bolder text-uppercase d-block mb-2 ps-1" style={{ fontSize: '0.65rem', letterSpacing: '1px' }}>Duration</label>
                                 <select
                                    className="bg-transparent border-0 text-dark w-100 p-0 ps-1 fw-bold form-select form-select-sm"
                                    value={bookingForm.duration}
                                    onChange={e => setBookingForm(p => ({ ...p, duration: e.target.value }))}
                                    style={{ outline: 'none', boxShadow: 'none', fontSize: '1rem', fontFamily: 'Outfit', backgroundPosition: 'right 0 center' }}
                                 >
                                    <option value="12 Months">12 Months</option>
                                    <option value="6 Months">6 Months</option>
                                    <option value="3 Months">3 Months</option>
                                    <option value="Flexible">Flexible</option>
                                 </select>
                              </div>
                           </div>
                        )}

                        {!isLandlord() && (
                           <button
                              className="btn w-100 fw-bolder text-white py-3 rounded-pill mb-4 shadow"
                              style={{ background: 'linear-gradient(to right, var(--primary), var(--primary-dark))', fontSize: '1.1rem', letterSpacing: '0.5px', transition: 'transform 0.2s', border: 'none' }}
                              onMouseOver={e => e.currentTarget.style.transform = 'scale(1.02)'}
                              onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                              onClick={handleBooking}
                              disabled={bookingLoading || property.status !== 'AVAILABLE'}
                           >
                              {bookingLoading
                                 ? <><span className="spinner-border spinner-border-sm me-2" /> Processing...</>
                                 : property.status !== 'AVAILABLE'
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
                                 <div className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.05rem' }}>Listed by {property.landlordName || 'Landlord'}</div>
                                 <div className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                                    <i className="bi bi-shield-fill-check text-success" /> Verified Account
                                 </div>
                              </div>
                           </div>
                           {!isLandlord() && (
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
                        {!isLandlord() && (
                           <button
                              className="btn bg-white rounded-pill fw-bold py-3 flex-grow-1 border shadow-sm d-flex align-items-center justify-content-center gap-2 hover-lift"
                              style={{ color: isSaved ? 'var(--danger)' : 'var(--text-main)', borderColor: isSaved ? '#fecaca' : 'var(--border-light)', transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                              onClick={handleSave}
                           >
                              <i className={`bi ${isSaved ? 'bi-heart-fill' : 'bi-heart'}`} style={{ color: isSaved ? 'var(--danger)' : 'var(--text-muted)' }} />
                              {isSaved ? 'Saved' : 'Save'}
                           </button>
                        )}
                        {isOwner && (
                           <button
                              className="btn bg-white rounded-pill fw-bold py-3 flex-grow-1 border shadow-sm d-flex align-items-center justify-content-center gap-2 hover-lift"
                              style={{ color: 'var(--primary)', borderColor: 'var(--primary-light)' }}
                              onClick={() => navigate(`/landlord/properties/${property.id}/edit`)}
                           >
                              <i className="bi bi-pencil-square" /> Edit Listing
                           </button>
                        )}
                        <button
                           className="btn bg-white rounded-pill fw-bold py-3 flex-grow-1 border shadow-sm d-flex align-items-center justify-content-center gap-2 hover-lift"
                           style={{ borderColor: 'var(--border-light)', color: 'var(--text-main)', transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                           onClick={handleShare}
                        >
                           <i className="bi bi-box-arrow-up text-muted" /> Share
                        </button>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* ── SIMILAR PROPERTIES ── */}
         <div className="bg-white border-top pb-5">
            <SimilarProperties propertyId={id} type={property.type} city={property.city} />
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
                  {msgCount === 0 && (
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
                        <div className="d-flex gap-2 align-items-center mb-3">
                           {[0, 1].map(i => (
                              <div key={i} className="rounded-pill flex-grow-1" style={{ height: 4, background: i < msgCount ? 'var(--primary)' : 'var(--border-light)', transition: 'background 0.3s' }} />
                           ))}
                           <span className="text-muted ms-1" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{msgCount}/2 sent</span>
                        </div>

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

         {/* ── IMMERSIVE 360 MODAL ── */}
         {show360Modal && (
            <div className="modal-backdrop fixed-top w-100 h-100" style={{ background: 'rgba(5,9,20,0.98)', zIndex: 1050, display: 'flex', flexDirection: 'column', backdropFilter: 'blur(5px)' }}>
               <div className="d-flex justify-content-between align-items-center p-4 p-md-5">
                  <div className="text-white fw-bolder d-flex align-items-center gap-3" style={{ fontFamily: 'Outfit', fontSize: '1.5rem', letterSpacing: '-0.5px' }}>
                     <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 44, height: 44, background: 'var(--primary)' }}>
                        <i className="bi bi-badge-vr text-white" />
                     </div>
                     Virtual Walkthrough
                  </div>
                  <button className="btn btn-outline-light rounded-circle d-flex align-items-center justify-content-center hover-lift"
                     style={{ width: 48, height: 48, border: '2px solid rgba(255,255,255,0.2)' }}
                     onClick={() => setShow360Modal(false)}>
                     <i className="bi bi-x-lg text-white fs-5" />
                  </button>
               </div>
               <div className="flex-grow-1 position-relative px-md-5 pb-5 pt-2">
                  <div className="w-100 h-100 rounded-4 overflow-hidden shadow-lg border" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
                     <Viewer360 images={images360} />
                  </div>
               </div>
            </div>
         )}
      </div>
   )
}