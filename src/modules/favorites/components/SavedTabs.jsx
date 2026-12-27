import React from 'react'
import { NavLink } from 'react-router-dom'

/** Switches between saved homes and saved searches. */
export default function SavedTabs() {
  return (
    <nav className="tabs" aria-label="Saved">
      <NavLink to="/student/favorites">Homes</NavLink>
      <NavLink to="/student/saved-searches">Searches</NavLink>
    </nav>
  )
}
