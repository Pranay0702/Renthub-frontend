/**
 * Every link of the navigation, per role. `bar` links are shown in the desktop bar, the others in the
 * menu under the person's name. The mobile drawer shows them all.
 */
const LINKS = {
  STUDENT: [
    { to: '/student/dashboard', label: 'Dashboard', icon: 'bi-speedometer2', bar: true },
    { to: '/student/bookings', label: 'Bookings', icon: 'bi-calendar-check', bar: true },
    { to: '/student/visits', label: 'Visits', icon: 'bi-calendar2-week', bar: true },
    { to: '/messages', label: 'Messages', icon: 'bi-chat-dots-fill', bar: true },
    { to: '/student/favorites', label: 'Saved', icon: 'bi-heart-fill', bar: true },
    { to: '/student/saved-searches', label: 'Saved Searches', icon: 'bi-bell' },
    { to: '/student/roommates', label: 'Roommate Finder', icon: 'bi-people-fill' },
    { to: '/student/payments', label: 'Payments', icon: 'bi-credit-card' },
  ],
  LANDLORD: [
    { to: '/landlord/dashboard', label: 'Dashboard', icon: 'bi-speedometer2', bar: true },
    { to: '/landlord/bookings', label: 'Requests', icon: 'bi-calendar-check', bar: true },
    { to: '/landlord/visits', label: 'Visits', icon: 'bi-calendar2-week', bar: true },
    { to: '/landlord/payments', label: 'Payments', icon: 'bi-credit-card', bar: true },
    { to: '/messages', label: 'Messages', icon: 'bi-chat-dots-fill', bar: true },
    { to: '/landlord/properties/new', label: 'Add Property', icon: 'bi-plus-circle-fill' },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Admin Panel', icon: 'bi-shield-fill', bar: true },
  ],
}
const BROWSE = [
  { to: '/', label: 'Home', icon: 'bi-house-fill' },
  { to: '/search', label: 'Browse Properties', icon: 'bi-map-fill' },
]

export const barLinks = (role) => (LINKS[role] || []).filter(link => link.bar)
export const menuLinks = (role) => (LINKS[role] || []).filter(link => !link.bar)
export const drawerLinks = (role) => [
  ...(role === 'STUDENT' ? BROWSE : []),
  ...(LINKS[role] || []),
  { to: '/profile', label: 'Profile & Settings', icon: 'bi-person-circle' },
]
