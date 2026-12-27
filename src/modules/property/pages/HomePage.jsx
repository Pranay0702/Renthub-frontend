import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { smallImage } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import PropertyCard from '@/modules/property/components/PropertyCard'
import Skyline from '@/modules/property/components/Skyline'
import PropertyCardSkeleton from '@/shared/components/PropertyCardSkeleton'
import Footer from '@/shared/components/Footer'
import { useCities } from '@/shared/hooks/useCities'
import { getPublicStats, getRecommendations, searchProperties } from '@/services/propertyService'
import './home.css'

const TYPES = [
  { label: 'All homes', value: '' },
  { label: 'Rooms', value: 'ROOM' },
  { label: 'Flats', value: 'FLAT' },
  { label: 'Apartments', value: 'APARTMENT' },
  { label: 'Hostels', value: 'HOSTEL' },
  { label: 'Houses', value: 'HOUSE' },
]

const count = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`

/** Places for up to four real prices on the drawn map */
const MAP_SPOTS = [[330, 92], [150, 150], [500, 165], [640, 70]]

function MapArt({ listings }) {
  return (
    <svg className="lp-tile-art" viewBox="0 0 760 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M-10 205C120 150 190 250 330 200S560 215 770 130" fill="none" stroke="#9cc9d8" strokeWidth="24" />
      <path d="M40 -10L110 270M-10 95L770 60M250 -10L300 270M430 -10C420 90 470 160 560 270M-10 30L240 125L770 215M610 -10L700 270" fill="none" stroke="#fff" strokeWidth="9" />
      <path d="M455 18h110v36H458zM125 180h80v44h-68z" fill="#a9d0b4" />
      {listings.slice(0, MAP_SPOTS.length).map((p, i) => {
        const [x, y] = MAP_SPOTS[i], label = `Rs. ${Number(p.pricePerMonth).toLocaleString()}`, w = label.length * 8.4 + 26
        return (
          <g key={p.id}>
            <rect x={x - w / 2} y={y} width={w} height="34" rx="17" fill={i === 0 ? '#0f766e' : '#fff'} />
            <text x={x} y={y + 22.5} textAnchor="middle" fill={i === 0 ? '#fff' : '#0f2f2c'}>{label}</text>
          </g>
        )
      })}
    </svg>
  )
}

function LeaseArt() {
  return (
    <svg className="lp-tile-art" viewBox="0 0 480 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M95 20h290v230H95z" fill="#fff" />
      <path d="M125 52h130M125 74h230M125 92h200" stroke="#dccfb6" strokeWidth="7" strokeLinecap="round" />
      {[...Array(12)].map((_, i) => (
        <rect key={i} x={125 + (i % 6) * 39} y={114 + Math.floor(i / 6) * 32} width="31" height="24" rx="7" fill={i < 5 ? '#0f766e' : '#f3e6cf'} />
      ))}
      <path d="M128 212c14 -26 24 -24 16 -4s16 -18 22 -10s4 12 16 0s10 8 24 0s18 6 36 -4" fill="none" stroke="#c2410c" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

function MatesArt() {
  return (
    <svg className="lp-tile-art" viewBox="0 0 760 230" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      <path d="M0 214h760v20H0z" fill="#7c3a27" />
      <path d="M452 214V40h170v174z" fill="#fff" /><path d="M464 52h146v150H464zM537 52v150M464 122h146" fill="#ffd98a" stroke="#fff" strokeWidth="8" />
      <path d="M118 214v-52h196v52M118 176h196" fill="#0f766e" stroke="#0b5c55" strokeWidth="8" strokeLinejoin="round" />
      <path d="M150 164c0 -62 66 -62 66 0z" fill="#c2410c" /><circle cx="183" cy="94" r="22" fill="#8a4b32" /><path d="M160 92c0 -34 46 -34 46 0c-14 -10 -30 -12 -46 0z" fill="#2a1a14" />
      <path d="M222 164c0 -62 66 -62 66 0z" fill="#e9b949" /><circle cx="255" cy="94" r="22" fill="#b9754f" /><path d="M232 100c-6 -44 52 -44 46 6c-8 -14 -22 -24 -46 -6z" fill="#2a1a14" />
      <path d="M372 214v-44h38v44z" fill="#c2410c" /><path d="M391 170c-34 -18 -26 -52 -20 -62c14 14 20 34 20 62c0 -34 10 -56 28 -66c6 26 0 50 -28 66" fill="#3f7d55" />
    </svg>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const cities = useCities()
  const [listings, setListings] = useState([])
  const [newest, setNewest] = useState([])
  const [recommended, setRecommended] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeType, setActiveType] = useState('')
  const [search, setSearch] = useState({ place: '', type: '', maxPrice: '' })

  useEffect(() => { getPublicStats().then(setStats).catch(() => {}) }, [])

  useEffect(() => {
    let current = true
    searchProperties({ page: 0, size: 6, type: activeType || undefined })
      .then(result => {
        if (!current) return
        setListings(result.items)
        if (!activeType) setNewest(result.items)
      })
      .catch(() => { if (current) setListings([]) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [activeType])

  useEffect(() => {
    if (user?.role !== 'STUDENT') return
    getRecommendations().then(setRecommended).catch(() => {})
  }, [user?.role])

  const change = e => setSearch(old => ({ ...old, [e.target.name]: e.target.value }))

  const handleSearch = e => {
    e.preventDefault()
    const place = search.place.trim()
    const city = cities.find(c => c.name.toLowerCase() === place.toLowerCase())
    const params = new URLSearchParams()
    if (place) params.set(city ? 'city' : 'keyword', city ? city.name : place)
    if (search.type) params.set('type', search.type)
    if (search.maxPrice) params.set('maxPrice', search.maxPrice)
    navigate(params.size ? `/search?${params}` : '/search')
  }

  const tour = newest.find(p => p.tours360?.length && p.images?.length) || newest.find(p => p.images?.length)
  const landlord = user?.role === 'LANDLORD'

  return (
    <div>
      <section className="lp-hero">
        <div className="container lp-hero-text">
          <h1>Find a home near your college</h1>
          <p>Search rooms, flats and hostels across Nepal, look around in 360°, then book and pay your rent online.</p>
          <form className="lp-search" onSubmit={handleSearch} id="hero-search-form">
            <label>
              <span>Where</span>
              <input id="hero-search-input" name="place" value={search.place} onChange={change} list="hero-cities" placeholder="City, area or keyword" autoComplete="off" />
            </label>
            <label>
              <span>Type</span>
              <select name="type" value={search.type} onChange={change}>
                {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label>
              <span>Monthly rent up to</span>
              <input name="maxPrice" type="number" min="0" step="500" inputMode="numeric" value={search.maxPrice} onChange={change} placeholder="Any amount" />
            </label>
            <button type="submit" id="hero-search-btn">Search</button>
          </form>
          <datalist id="hero-cities">{cities.map(c => <option key={c.name} value={c.name} />)}</datalist>
          <nav className="lp-cities" aria-label="Homes by city">
            {cities.slice(0, 4).map(c => <Link key={c.name} to={`/search?city=${encodeURIComponent(c.name)}`}>{c.name}</Link>)}
          </nav>
        </div>
        <Skyline listings={newest} />
      </section>

      <section className="lp-section">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-3">
            <div>
              <h2>New on RentHub</h2>
              {stats && (
                <p className="lp-lead">
                  {count(stats.listings, 'home', 'homes')} listed, with distances to {count(stats.colleges, 'college', 'colleges')}.
                </p>
              )}
            </div>
            <Link to="/search" id="view-all-properties" className="lp-link">See all homes <i className="bi bi-arrow-right" /></Link>
          </div>

          <div className="lp-types">
            {TYPES.map(t => (
              <button key={t.value} type="button" id={`type-filter-${t.value || 'all'}`} aria-pressed={activeType === t.value}
                onClick={() => { if (t.value !== activeType) { setLoading(true); setActiveType(t.value) } }}>
                {t.label}
              </button>
            ))}
          </div>

          {!loading && listings.length === 0 ? (
            <p className="lp-lead">Nothing here right now. Try another type, or <Link to="/search" className="lp-link">see all homes</Link>.</p>
          ) : (
            <div className="row g-4">
              {loading
                ? [...Array(3)].map((_, i) => <div className="col-sm-6 col-lg-4" key={i}><PropertyCardSkeleton /></div>)
                : listings.map(p => <div className="col-sm-6 col-lg-4" key={p.id}><PropertyCard property={p} /></div>)}
            </div>
          )}
        </div>
      </section>

      {user?.role === 'STUDENT' && recommended.length > 0 && (
        <section className="lp-section pt-0">
          <div className="container">
            <h2 className="mb-4">Picked for you</h2>
            <div className="row g-4">
              {recommended.slice(0, 3).map(p => <div className="col-sm-6 col-lg-4" key={p.id}><PropertyCard property={p} /></div>)}
            </div>
          </div>
        </section>
      )}

      <section className="lp-section" style={{ background: 'var(--bg-surface)' }}>
        <div className="container">
          <h2>From first search to moving in</h2>
          <div className="lp-bento">
            <Link to="/search" className="lp-tile wide" id="map-cta-btn">
              <div className="lp-tile-text">
                <h3>See every rent on the map</h3>
                <p>Move the map and the list follows. Pick your college to see how far each home is.</p>
              </div>
              <MapArt listings={newest} />
            </Link>
            <Link to={tour ? `/properties/${tour.id}` : '/search'} className="lp-tile slim tour">
              {tour && <img {...smallImage(tour.images[0].imageUrl)} alt="" loading="lazy" />}
              <span className="lp-tour-mark" aria-hidden="true">360°</span>
              <div className="lp-tile-text">
                <h3>Look around before you visit</h3>
                <p>Homes with a 360° tour let you stand in the room from your phone.</p>
              </div>
            </Link>
            <Link to={user?.role === 'STUDENT' ? '/student/bookings' : '/register'} className="lp-tile slim lease">
              <div className="lp-tile-text">
                <h3>Sign and pay in one place</h3>
                <p>Sign the lease online, then pay each month with eSewa or cash.</p>
              </div>
              <LeaseArt />
            </Link>
            <Link to={user?.role === 'STUDENT' ? '/student/roommates' : '/register'} className="lp-tile wide mates">
              <div className="lp-tile-text">
                <h3>Share the rent</h3>
                <p>Find students who want the same city and have a similar budget.</p>
              </div>
              <MatesArt />
            </Link>
          </div>
        </div>
      </section>

      {(!user || landlord) && (
        <section className="lp-section lp-landlord">
          <div className="container">
            <div>
              <h2>Have a room to rent out?</h2>
              <p>Add photos, rooms and a 360° tour. You approve every booking and see each month&apos;s rent as it comes in.</p>
            </div>
            <Link to={landlord ? '/landlord/properties/new' : '/register'} id="hiw-cta">List your property</Link>
          </div>
        </section>
      )}

      <Footer />
    </div>
  )
}
