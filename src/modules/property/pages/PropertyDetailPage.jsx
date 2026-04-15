import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import Viewer360 from '@/modules/property/components/Viewer360'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow
});
L.Marker.prototype.options.icon = DefaultIcon;

export default function PropertyDetailPage() {
  const { id } = useParams()
  const { user, isStudent } = useAuth()
  const navigate = useNavigate()

  const [property, setProperty]           = useState(null)
  const [loading, setLoading]             = useState(true)
  const [bookingForm, setBookingForm]     = useState({ moveInDate: '', duration: '12 Months' })
  const [bookingLoading, setBookingLoading] = useState(false)
  const [isSaved, setIsSaved] = useState(false);

  // Map amenities to specific premium icons if possible
  const getAmenityIcon = (name) => {
      const n = name.toLowerCase()
      if(n.includes('wifi') || n.includes('internet')) return 'bi-wifi'
      if(n.includes('kitchen') || n.includes('cooking')) return 'bi-cup-hot'
      if(n.includes('security') || n.includes('guard')) return 'bi-shield-check'
      if(n.includes('gym') || n.includes('fitness')) return 'bi-bicycle'
      if(n.includes('parking')) return 'bi-car-front'
      if(n.includes('ac') || n.includes('air')) return 'bi-snow'
      return 'bi-check-circle'
  }

  useEffect(() => {
    api.get(`/properties/${id}`)
      .then(res => setProperty(res.data.data))
      .catch(() => toast.error('Property not found'))
      .finally(() => setLoading(false))
  }, [id])

   const handleSave = async () => {
   if (!user) return navigate('/login');
   try {
      const res = await api.post(`/favorites/toggle/${property.id}`);
      setIsSaved(res.data.data);
      toast.success(res.data.message);
   } catch { toast.error('Failed to save'); }
   };


  const handleBooking = async (e) => {
    e.preventDefault()
    if (!user) return navigate('/login')
    setBookingLoading(true)
    try {
      await api.post('/bookings', {
        propertyId: property.id,
        moveInDate: bookingForm.moveInDate,
        message: `Requested Duration: ${bookingForm.duration}`,
      })
      toast.success('Lease request sent securely!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed. Please try again.')
    } finally {
      setBookingLoading(false)
    }
  }

  if (loading) return (
    <div className="spinner-overlay">
      <div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} />
    </div>
  )
  if (!property) return (
    <div className="container py-5 text-center">
      <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>Property Not Found</h3>
    </div>
  )

  const normalImages = property.images?.filter(i => !(i.is360 || i['360'])) || []
  const images360    = property.images?.filter(i => i.is360 || i['360'])    || []
  const hasImages = normalImages.length > 0
  
  const mainImg = hasImages ? normalImages[0].imageUrl : 'https://placehold.co/1200x800?text=No+Image'
  const subImg1 = normalImages.length > 1 ? normalImages[1].imageUrl : 'https://placehold.co/600x400?text=Secondary'
  const subImg2 = normalImages.length > 2 ? normalImages[2].imageUrl : 'https://placehold.co/600x400?text=Tertiary'

  return (
    <div className="container py-5">
      <button className="btn-back mb-3" onClick={() => navigate(-1)}>
        <i className="bi bi-arrow-left" /> Discover
      </button>

      {/* Asymmetrical Image Gallery */}
      <div className="row g-2 mb-5" style={{ height: '500px' }}>
         <div className="col-12 col-md-8 h-100 position-relative">
            <img src={mainImg} className="w-100 h-100 object-fit-cover" style={{ borderRadius: 'var(--radius-xl) 0 0 var(--radius-xl)' }} alt="Main" onError={e=>e.target.src='https://placehold.co/1200x800'}/>
            {images360.length > 0 && (
                <button className="position-absolute btn btn-dark rounded-pill px-4 py-2" style={{ bottom: 24, left: 24, background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.1)' }} onClick={() => document.getElementById('tour-section').scrollIntoView({ behavior: 'smooth' })}>
                   <i className="bi bi-badge-vr me-2"/> VIRTUAL TOUR
                </button>
            )}
         </div>
         <div className="col-12 col-md-4 h-100 d-none d-md-flex flex-column gap-2 position-relative">
            <img src={subImg1} className="w-100 object-fit-cover" style={{ height: 'calc(50% - 4px)', borderRadius: '0 var(--radius-xl) 0 0' }} alt="Sub 1" onError={e=>e.target.src='https://placehold.co/600x400'}/>
            <img src={subImg2} className="w-100 object-fit-cover" style={{ height: 'calc(50% - 4px)', borderRadius: '0 0 var(--radius-xl) 0' }} alt="Sub 2" onError={e=>e.target.src='https://placehold.co/600x400'}/>
            
            <button>View {normalImages.length} Photos</button>
         </div>
      </div>

      <div className="row g-5">
        {/* Left column (Content) */}
        <div className="col-lg-8">
            
            {/* Header */}
            <div className="mb-4">
               <div className="d-flex gap-2 align-items-center mb-3">
                  <span className="badge rounded-pill" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)', padding: '0.4rem 0.8rem', fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                     VERIFIED {property.type}
                  </span>
                  {/* <span className="badge rounded-pill" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--secondary)', padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
                     <i className="bi bi-star-fill text-warning me-1"/> 4.9 (124 REVIEWS)
                  </span> */}
               </div>
               
               <h1 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '2.75rem', letterSpacing: '-1px' }}>
                  {property.title}
               </h1>
               <div className="text-muted d-flex align-items-center gap-2" style={{ fontSize: '1.1rem' }}>
                  <i className="bi bi-geo-alt text-primary" />
                  {property.address}, {property.city}, {property.district}
               </div>
            </div>

            {/* Stats Bar */}
            <div className="d-flex align-items-center gap-5 pb-5 mb-5 border-bottom justify-content-between justify-content-md-start">
               <div>
                  <div className="text-uppercase fw-bold text-muted mb-1" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Space</div>
                  <div className="fw-bold text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.25rem' }}>{property.areaSqFt || '850'} sq ft</div>
               </div>
               <div>
                  <div className="text-uppercase fw-bold text-muted mb-1" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Bedroom</div>
                  <div className="fw-bold text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.25rem' }}>{property.bedrooms || 'Studio'}</div>
               </div>
               <div>
                  <div className="text-uppercase fw-bold text-muted mb-1" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Bathroom</div>
                  <div className="fw-bold text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.25rem' }}>{property.bathrooms || '1'} Bath</div>
               </div>
               <div>
                  <div className="text-uppercase fw-bold text-muted mb-1" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Floor</div>
                  <div>{property.floorNumber ? `Floor ${property.floorNumber}` : 'N/A'}</div>
               </div>
            </div>

            {/* Description */}
            <div className="mb-5 pb-5 border-bottom">
               <h3 className="fw-bold text-dark mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.5rem' }}>About this sanctuary</h3>
               <p className="text-muted" style={{ fontSize: '1.05rem', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                  {property.description || "Experience elevated student living in this architecturally curated studio. Designed specifically for graduates and young professionals, the Lumina Heights offers a seamless blend of productivity zones and relaxation corners.\n\nThe space features Italian cabinetry, professional-grade appliances, and acoustic insulation that guarantees a silent study environment in the heart of the city. Floor-to-ceiling windows provide unobstructed views of the sunset over the park."}
               </p>
               <button className="btn text-primary fw-bold p-0 mt-2">Show more <i className="bi bi-chevron-right small"/></button>
            </div>

            {/* Amenities */}
            <div className="mb-5 pb-5 border-bottom">
               <h3 className="fw-bold text-dark mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.5rem' }}>Curated Amenities</h3>
               <div className="row g-4">
                  {(property.amenities?.length ? property.amenities : ['Gigabit Fiber', 'Artisan Kitchen', 'Wellness Suite', 'Smart Security']).map((am, i) => (
                      <div className="col-12 col-md-6 d-flex align-items-center gap-3" key={i}>
                          <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>
                              <i className={`bi ${getAmenityIcon(am)} fs-5`} />
                          </div>
                          <div>
                              <div className="fw-bold text-dark" style={{fontFamily: 'Outfit'}}>{am}</div>
                              {/* Fake subtext for mockup realism if it's the default array */}
                              {!property.amenities?.length && <div className="text-muted small">Premium inclusion</div>}
                          </div>
                      </div>
                  ))}
               </div>
            </div>
            
            {/* 360 viewer */}
            {images360.length > 0 && (
              <div className="mb-5 pb-5 border-bottom" id="tour-section">
                <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>360° Virtual Tour</h3>
                <div className="rounded-4 overflow-hidden shadow-sm" style={{ border: '1px solid var(--border-light)'}}>
                   <Viewer360 images={images360} />
                </div>
              </div>
            )}

            {/* Neighborhood / Map */}
            {property.latitude && property.longitude && (
              <div className="mb-5 pb-5 border-bottom">
                <h3 className="fw-bold text-dark mb-4" style={{ fontFamily: 'Outfit', fontSize: '1.5rem' }}>The Neighborhood</h3>
                <div className="rounded-4 overflow-hidden position-relative" style={{ height: 350, border: '1px solid var(--border-light)' }}>
                   <MapContainer 
                    center={[property.latitude, property.longitude]} 
                    zoom={15} 
                    scrollWheelZoom={false} 
                    style={{ height: '100%', width: '100%', zIndex: 0, filter: 'grayscale(100%) invert(90%)' }} // Giving it a dark theme style map
                  >
                    <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
                    <Marker position={[property.latitude, property.longitude]}>
                      <Popup><div className="fw-bold text-dark">{property.title}</div></Popup>
                    </Marker>
                  </MapContainer>
                  
                  {/* Floating informational overlay */}
                  <div className="position-absolute bottom-0 start-0 m-4 p-4 rounded-4 shadow-lg text-white" style={{ background: 'rgba(15,23,42,0.95)', backdropFilter: 'blur(10px)', zIndex: 1, maxWidth: '300px' }}>
                      <div className="fw-bold mb-1" style={{fontFamily: 'Outfit'}}>Prime Location</div>
                      <div className="small text-white-50">{property.district}, {property.city}</div>
                  </div>
                </div>
              </div>
            )}
            
        </div>

        {/* Right Sidebar (Leasing) */}
        <div className="col-lg-4">
           <div className="sticky-top" style={{ top: '100px', zIndex: 10 }}>
              
              <div className="panel p-4 pb-5 shadow-lg border-0 mb-3" style={{ background: 'var(--secondary)' }}>
                 {/* Pricing Header */}
                 <div className="d-flex justify-content-between align-items-center mb-4">
                    <div className="text-white">
                        <span className="fw-bolder" style={{ fontFamily: 'Outfit', fontSize: '2rem' }}>Rs. {Number(property.pricePerMonth).toLocaleString()}</span>
                        <span className="text-white-50 ms-1">/ month</span>
                    </div>
                    <span className="badge rounded-pill" style={{ background: 'rgba(255,255,255,0.1)', color: 'white', padding: '0.4rem 0.8rem', fontSize: '0.7rem', letterSpacing: '1px' }}>
                        ALL INCLUSIVE
                    </span>
                 </div>

                 {/* Custom Forms */}
                 <div className="px-3 py-2 rounded-3 mb-4" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                     <div className="d-flex border-bottom pb-2 mb-2" style={{ borderColor: 'rgba(255,255,255,0.1) !important' }}>
                         <div className="flex-grow-1 pe-2 border-end" style={{ borderColor: 'rgba(255,255,255,0.1) !important' }}>
                             <label className="text-white-50 fw-bold text-uppercase d-block mb-1" style={{ fontSize: '0.65rem', letterSpacing: '1px' }}>Lease Start</label>
                             <input type="date" className="bg-transparent border-0 text-white w-100 p-0 shadow-none outline-none" 
                                    value={bookingForm.moveInDate} onChange={e=>setBookingForm(p=>({...p, moveInDate: e.target.value}))}
                                    style={{ colorScheme: 'dark' }} required/>
                         </div>
                     </div>
                     <div className="d-flex pt-1 pb-1">
                         <div className="flex-grow-1">
                             <label className="text-white-50 fw-bold text-uppercase d-block mb-1" style={{ fontSize: '0.65rem', letterSpacing: '1px' }}>Duration</label>
                             <select className="bg-transparent border-0 text-white w-100 p-0 shadow-none outline-none" 
                                     value={bookingForm.duration} onChange={e=>setBookingForm(p=>({...p, duration: e.target.value}))}>
                                 <option className="text-dark">12 Months</option>
                                 <option className="text-dark">6 Months</option>
                                 <option className="text-dark">Flexible</option>
                             </select>
                         </div>
                     </div>
                 </div>

                 {/* Buttons */}
                 <button className="btn w-100 fw-bold rounded-pill text-white py-3 mb-3" style={{ background: 'linear-gradient(135deg, var(--success), #00D281)', fontSize: '1.05rem', boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)' }} onClick={handleBooking} disabled={bookingLoading}>
                    {bookingLoading ? 'Processing...' : 'Request to Lease'}
                 </button>
                 <button className="btn w-100 fw-bold rounded-pill text-white py-3 border mb-4 shadow-none" style={{ background: 'transparent', borderColor: 'rgba(255,255,255,0.3)', fontSize: '1.05rem', transition: 'var(--transition-fast)' }} onMouseOver={e=>e.currentTarget.style.background='rgba(255,255,255,0.1)'} onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                    Schedule Tour
                 </button>

                 <p className="text-center text-white-50 small mb-4 lh-base" style={{ fontSize: '0.8rem' }}>
                    No credit card required for scheduling. <br/>Subject to graduate verification.
                 </p>

                 {/* Rep */}
                 <div className="d-flex align-items-center justify-content-between pt-4 border-top" style={{ borderColor: 'rgba(255,255,255,0.1) !important' }}>
                    <div className="d-flex align-items-center gap-2">
                       <img src="https://placehold.co/100x100" className="rounded-circle" style={{ width: 40, height: 40 }} alt="Rep" />
                       <div>
                          <div className="text-white fw-bold small">Listed by {property.landlordName || 'Marcus Thorne'}</div>
                          <div className="text-white-50" style={{fontSize: '0.7rem'}}>Lumina Property Group</div>
                       </div>
                    </div>
                    <button className="btn btn-sm rounded-circle text-white d-flex align-items-center justify-content-center" style={{ width: 36, height: 36, background: 'rgba(255,255,255,0.1)' }}>
                       <i className="bi bi-chat-dots-fill"/>
                    </button>
                 </div>
              </div>

              {/* Outside buttons */}
              <div className="d-flex gap-3">
                 <button className="btn rounded-pill fw-bold bg-dark text-white flex-grow-1 py-3 border-0 d-flex align-items-center justify-content-center gap-2" style={{ background: 'var(--bg-surface)' }}>
                    <i className="bi bi-heart text-success"/> Save
                 </button>
                 <button className="btn rounded-pill fw-bold bg-dark text-white flex-grow-1 py-3 border-0 d-flex align-items-center justify-content-center gap-2" style={{ background: 'var(--bg-surface)' }}>
                    <i className="bi bi-share"/> Share
                 </button>
              </div>

           </div>
        </div>
      </div>
    </div>
  )
}
