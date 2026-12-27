import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Skyline from '@/modules/property/components/Skyline'
import { getPublicStats } from '@/services/propertyService'
import Footer from '@/shared/components/Footer'
import './started.css'

export default function GetStartedPage() {
  const [stats, setStats] = useState(null)
  useEffect(() => { getPublicStats().then(setStats).catch(() => {}) }, [])
  const homes = stats?.listings

  return (
    <div>
      <section className="gs-top">
        <div className="container">
          <h1>Renting near college, made simple.</h1>
          <p>{homes > 0 ? `${homes} ${homes === 1 ? 'home is' : 'homes are'} listed right now. ` : ''}Pick the side you are on and see how it works.</p>
        </div>
        <Skyline />
      </section>
      <div className="container pb-5 mb-4">
        <div className="gs-paths">
          <section className="gs-path student">
            <h2>I need a place</h2>
            <p>For students, and everyone sharing with them.</p>
            <ol>
              <li>Search on the map and check the distance to your college.</li>
              <li>Look around in 360° and message the landlord.</li>
              <li>Request the room, sign the lease online and pay with eSewa or cash.</li>
            </ol>
            <Link to="/register" className="btn-rh btn-rh-primary" id="gs-create-account">Create Account</Link>
          </section>
          <section className="gs-path landlord">
            <h2>I have rooms to let</h2>
            <p>For owners of rooms, flats, houses and hostels.</p>
            <ol>
              <li>Publish your home with photos, video and a 360° tour.</li>
              <li>Verify your identity to get the badge students look for.</li>
              <li>Approve requests, sign leases and keep track of every payment.</li>
            </ol>
            <Link to="/register" className="btn-rh btn-rh-accent">List your home</Link>
          </section>
        </div>
        <p className="text-center mt-4 mb-0">Already have an account? <Link className="link" to="/login">Sign in</Link> or <Link className="link" to="/search">look around first</Link>.</p>
      </div>
      <Footer />
    </div>
  )
}
