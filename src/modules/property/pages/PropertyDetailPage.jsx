import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useFavorites } from '@/modules/favorites/FavoritesContext'
import Viewer360 from '@/modules/property/components/Viewer360'
import PropertyCard from '@/modules/property/components/PropertyCard'
import PhotoGallery from '@/modules/property/components/PhotoGallery'
import ReviewSection from '@/modules/property/components/ReviewSection'
import VisitTimeDialog from '@/modules/visits/components/VisitTimeDialog'
import MessageLandlord from '@/modules/property/components/MessageLandlord'
import { errorMessage, getFullImageUrl } from '@/api/axios'
import * as propertyService from '@/services/propertyService'
import { createBooking } from '@/services/bookingService'
import { requestVisit } from '@/services/visitService'
import { findThread } from '@/services/messageService'
import Avatar from '@/shared/components/Avatar'
import ReportModal from '@/shared/components/ReportModal'
import RoomPicker from '@/shared/components/RoomPicker'
import RentHubMap from '@/shared/components/RentHubMap'
import { getListingStatusLabel, getListingStatusStyle } from '@/shared/utils/listingStatus'
import { daysFromToday } from '@/shared/utils/dates'
import { addressLine, rupees, titleCase } from '@/shared/utils/format'
import { GENDER_PREFERENCES } from '@/shared/utils/constants'
import { useConfirm } from '@/shared/components/ConfirmProvider'
import './detail.css'

// Matched on whole words, so "Attached bathroom" is not taken for "AC"
const AMENITY_ICONS = [
   [/wi-?fi|internet/, 'bi-wifi'], [/kitchen|cooking/, 'bi-cup-hot'], [/cctv|camera/, 'bi-camera-video'],
   [/security|guard/, 'bi-shield-check'], [/gym|fitness/, 'bi-activity'], [/parking|garage/, 'bi-car-front'],
   [/\bac\b|air con/, 'bi-snow'], [/bath|toilet|shower/, 'bi-badge-wc'], [/water|plumbing/, 'bi-droplet'],
   [/electric|power|backup|inverter/, 'bi-lightning-charge'], [/heat|geyser/, 'bi-thermometer-high'], [/laundry|wash/, 'bi-basket'],
   [/balcony|terrace/, 'bi-sun'], [/garden/, 'bi-flower1'], [/furnish|bed/, 'bi-lamp'], [/\btv\b|cable/, 'bi-tv'], [/lift|elevator/, 'bi-arrow-down-up'],
]
const amenityIcon = (name) => AMENITY_ICONS.find(([words]) => words.test(name.toLowerCase()))?.[1] || 'bi-check2'

function SimilarProperties({ propertyId }) {
   const [similar, setSimilar] = useState([])
   useEffect(() => {
      propertyService.getSimilar(propertyId).then(setSimilar).catch(() => setSimilar([]))
   }, [propertyId])
   if (!similar.length) return null
   return (
      <section style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', padding: '3.5rem 0 4.5rem' }}>
         <div className="container">
            <div className="sec-head"><h2>Similar homes</h2></div>
            <div className="row g-4">
               {similar.slice(0, 3).map(p => <div className="col-sm-6 col-lg-4" key={p.id}><PropertyCard property={p} /></div>)}
            </div>
         </div>
      </section>
   )
}

function Description({ text }) {
   const [expanded, setExpanded] = useState(false)
   const isLong = text.length > 450
   return (
      <section className="detail-section">
         <h2>About this home</h2>
         <p className="detail-text">{isLong && !expanded ? `${text.slice(0, 450)}...` : text}</p>
         {isLong && <button type="button" className="btn-rh btn-rh-ghost mt-2 px-0" onClick={() => setExpanded(e => !e)}>{expanded ? 'Show less' : 'Read more'}</button>}
      </section>
   )
}

export default function PropertyDetailPage() {
   const confirm = useConfirm()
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
   const [show360Modal, setShow360Modal] = useState(false)
   const [showMsgModal, setShowMsgModal] = useState(false)
   const [thread, setThread] = useState([])
   const [collegeDistances, setCollegeDistances] = useState([])
   const viewRecordedRef = useRef(false)
   const [showVisit, setShowVisit] = useState(false)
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

   const handleVisit = async (visitAt, note) => {
      await requestVisit(property.id, visitAt, note)
      notifySuccess('Visit requested. The landlord will answer soon.')
      navigate('/student/visits')
   }

   const handleSave = () => (user ? toggle(property.id) : goToLogin())

   const handleDelete = async () => {
      if (!await confirm({ title: 'Delete this listing?', message: 'This cannot be undone.', confirmLabel: 'Delete', variant: 'danger' })) return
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

   const selectedRoom = rooms.find(r => r.id === selectedRoomId)
   const displayRent = selectedRoom?.effectiveRent ?? selectedRoom?.rentAmount ?? property?.pricePerMonth

   if (loading) return (
      <div className="spinner-overlay">
         <div className="spinner-rh" />
      </div>
   )
   if (!property) return (
      <div className="container page">
         <div className="panel empty">
            <i className="bi bi-house-x" />
            <h3>This home is not available</h3>
            <p>It may have been removed, or the link is wrong.</p>
            <Link className="btn-rh btn-rh-primary" to="/search">See all homes</Link>
         </div>
      </div>
   )

   const photos = property.images || []
   const tours = (property.tours360 || []).map(t => ({ imageUrl: t.tourUrl, id: t.id }))
   const full = property.status === 'FULLY_BOOKED' || (rooms.length > 0 && (property.availableRoomCount || 0) < 1)
   const facts = [
      [property.bedrooms, property.bedrooms === 1 ? 'bedroom' : 'bedrooms'],
      [property.bathrooms, property.bathrooms === 1 ? 'bathroom' : 'bathrooms'],
      [property.areaSqFt && Number(property.areaSqFt).toLocaleString(), 'square feet'],
      [property.totalRoomCount > 0 && `${property.availableRoomCount || 0} of ${property.totalRoomCount}`, 'rooms free'],
   ].filter(([value]) => value != null && value !== false && value !== 0)

   return (
      <div>
         <div className="container detail">
            <button className="btn-back" onClick={() => navigate(-1)} id="detail-back"><i className="bi bi-arrow-left" />Back</button>
            <header className="detail-head">
               <div>
                  <h1>{property.title}</h1>
                  <p>{titleCase(property.propertyType)} in {addressLine(property.address, property.district, property.city)}</p>
               </div>
               <div className="detail-tools">
                  {showStudentActions && (
                     <button type="button" className="btn-rh btn-rh-outline" onClick={handleSave} aria-pressed={isSaved}>
                        <i className={`bi ${isSaved ? 'bi-heart-fill text-danger' : 'bi-heart'}`} />{isSaved ? 'Saved' : 'Save'}
                     </button>
                  )}
                  <button type="button" className="btn-rh btn-rh-outline" onClick={handleShare}><i className="bi bi-box-arrow-up" />Share</button>
                  {isOwner && <Link className="btn-rh btn-rh-primary" to={`/landlord/properties/${property.id}/edit`}><i className="bi bi-pencil" />Edit Listing</Link>}
                  {isOwner && <button type="button" className="btn-rh btn-rh-danger-outline" onClick={handleDelete}><i className="bi bi-trash" />Delete</button>}
               </div>
            </header>

            <PhotoGallery photos={photos} title={property.title} onOpenTour={tours.length > 0 ? () => setShow360Modal(true) : null} />

            <div className="detail-body">
               <div>
                  {facts.length > 0 && <div className="detail-facts">{facts.map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>}

                  {property.description && <Description text={property.description} />}

                  {property.amenities?.length > 0 && (
                     <section className="detail-section">
                        <h2>What this place offers</h2>
                        <ul className="offers">{property.amenities.map(a => <li key={a}><i className={`bi ${amenityIcon(a)}`} />{a}</li>)}</ul>
                     </section>
                  )}

                  <section className="detail-section">
                     <h2>Renting terms</h2>
                     <dl className="terms">
                        <dt>Security deposit</dt><dd>{Number(property.securityDeposit) > 0 ? rupees(property.securityDeposit) : 'None'}</dd>
                        {property.furnishingStatus && <><dt>Furnishing</dt><dd>{titleCase(property.furnishingStatus)}</dd></>}
                        <dt>Who can rent</dt><dd>{GENDER_PREFERENCES.find(([v]) => v === property.genderPreference)?.[1] || 'Open to all'}</dd>
                        {property.rules && <><dt>House rules</dt><dd>{property.rules}</dd></>}
                     </dl>
                  </section>

                  {!showStudentActions && rooms.length > 0 && (
                     <section className="detail-section">
                        <h2>Rooms in this listing</h2>
                        <RoomPicker rooms={rooms} selectedId={selectedRoomId} onSelect={setSelectedRoomId} />
                     </section>
                  )}

                  {property.videos?.length > 0 && (
                     <section className="detail-section">
                        <h2>Video</h2>
                        <video src={getFullImageUrl(property.videos[0].videoUrl)} controls className="w-100" style={{ maxHeight: 440, borderRadius: 'var(--r-xl)', background: '#071f1d' }} />
                     </section>
                  )}

                  {(property.latitude != null || collegeDistances.length > 0) && (
                     <section className="detail-section">
                        <h2>Where it is</h2>
                        {property.latitude != null && property.longitude != null && (
                           <RentHubMap center={[property.latitude, property.longitude]} zoom={15} height={380} markerPosition={[property.latitude, property.longitude]} />
                        )}
                        {collegeDistances.length > 0 && (
                           <ul className="colleges">
                              {collegeDistances.map(c => (
                                 <li key={c.collegeId}>
                                    <span>{c.collegeName}</span>
                                    <span className="text-end">
                                       <strong>{c.distanceKm?.toFixed(1)} km</strong>
                                       {c.distanceKm <= 5 && c.estimatedWalkMinutes != null && <span className="muted">, about {c.estimatedWalkMinutes} min walk</span>}
                                    </span>
                                 </li>
                              ))}
                           </ul>
                        )}
                     </section>
                  )}

                  <ReviewSection propertyId={id} />
               </div>

               <aside className="h-100">
                  <div className="book">
                     <p className="book-price">{rupees(displayRent || property.pricePerMonth)} <small>a month{selectedRoom ? ` for ${selectedRoom.roomLabel}` : ''}</small></p>
                     <p className="book-status" style={{ color: getListingStatusStyle(property.status).color }}>{getListingStatusLabel(property.status)}</p>

                     {showStudentActions && !full && (
                        <form onSubmit={handleBooking} noValidate>
                           {rooms.length > 0 && (
                              <div className="field">
                                 <span className="form-label d-block">Room</span>
                                 <RoomPicker rooms={rooms} selectedId={selectedRoomId} onSelect={setSelectedRoomId} />
                              </div>
                           )}
                           <div className="row g-2 field">
                              <div className="col-6">
                                 <label className="form-label" htmlFor="book-date">Move in</label>
                                 <input id="book-date" type="date" className="form-control" min={daysFromToday(1)} value={bookingForm.moveInDate}
                                    onChange={e => setBookingForm(p => ({ ...p, moveInDate: e.target.value }))} />
                              </div>
                              <div className="col-6">
                                 <label className="form-label" htmlFor="book-months">Stay</label>
                                 <select id="book-months" className="form-select" value={bookingForm.durationMonths}
                                    onChange={e => setBookingForm(p => ({ ...p, durationMonths: Number(e.target.value) }))}>
                                    {[1, 3, 6, 9, 12, 18, 24].map(m => <option key={m} value={m}>{m} month{m === 1 ? '' : 's'}</option>)}
                                 </select>
                              </div>
                           </div>
                           <div className="field">
                              <label className="form-label" htmlFor="booking-message">Message (optional)</label>
                              <textarea id="booking-message" className="form-control" rows={2} maxLength={500} value={bookingForm.message}
                                 onChange={e => setBookingForm(p => ({ ...p, message: e.target.value }))} placeholder="Introduce yourself in a line or two" />
                           </div>
                           <button type="submit" className="btn-rh btn-rh-accent w-100 py-3" disabled={bookingLoading}>{bookingLoading ? 'Sending...' : 'Request to Lease'}</button>
                           <p className="form-hint text-center">You pay nothing until the landlord approves.</p>
                        </form>
                     )}
                     {showStudentActions && !full && (
                        <button type="button" id="btn-book-visit" className="btn-rh btn-rh-outline w-100 mt-3" onClick={() => setShowVisit(true)}><i className="bi bi-calendar2-week" />Book a visit first</button>
                     )}
                     {showStudentActions && full && <p className="muted mb-0">Every room is taken right now. Save this home to find it again later.</p>}
                     {isAdmin() && <p className="muted mb-0">You are viewing this as an administrator.</p>}

                     <div className="book-owner">
                        <Avatar name={property.landlordName || 'Landlord'} size={48} />
                        <div>
                           <Link to={`/users/${property.landlordId}/profile`}>{property.landlordName}</Link>
                           <div className="muted">{property.landlordVerified ? <><i className="bi bi-patch-check-fill text-success me-1" />Verified landlord</> : 'Not verified yet'}</div>
                           {property.landlordPhone && <div className="muted">{property.landlordPhone}</div>}
                        </div>
                        {showStudentActions && (
                           <button id="btn-message-landlord" type="button" className="btn-rh btn-rh-outline px-3" onClick={handleOpenMsg}><i className="bi bi-chat-dots" />Message</button>
                        )}
                     </div>
                     {showStudentActions && user && (
                        <button type="button" className="btn-rh btn-rh-ghost w-100 mt-3" onClick={() => setShowReport(true)}><i className="bi bi-flag" />Report this listing</button>
                     )}
                  </div>
               </aside>
            </div>
         </div>

         <SimilarProperties propertyId={id} />

         {showMsgModal && <MessageLandlord property={property} thread={thread} setThread={setThread} userId={user.id} onClose={() => setShowMsgModal(false)} />}
         <Viewer360 images={tours} isOpen={show360Modal} onClose={() => setShow360Modal(false)} />
         {showVisit && (
            <VisitTimeDialog title="Book a visit" submitLabel="Ask for this time" intro={`${property.landlordName} can accept, or suggest another time. All times are in Nepal time.`}
               notePlaceholder="For example: I will come with a friend" onSubmit={handleVisit} onClose={() => setShowVisit(false)} />
         )}
         {showReport && <ReportModal propertyId={property.id} propertyTitle={property.title} onClose={() => setShowReport(false)} />}
      </div>
   )
}
