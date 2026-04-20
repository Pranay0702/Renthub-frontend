import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './modules/auth/context/AuthContext'
import { ThemeProvider } from './modules/auth/context/ThemeContext'
import { ToastContainer } from 'react-toastify'
import { AnimatePresence } from 'framer-motion'

import Navbar from './shared/components/Navbar'
import ErrorBoundary from './shared/components/ErrorBoundary'
import HomePage from './modules/property/pages/HomePage'
import LoginPage from './modules/auth/pages/LoginPage'
import RegisterPage from './modules/auth/pages/RegisterPage'
import GetStartedPage from './modules/auth/pages/GetStartedPage'
import PropertyDetailPage from './modules/property/pages/PropertyDetailPage'
import AddPropertyPage from './modules/property/pages/AddPropertyPage'
import EditPropertyPage from './modules/property/pages/EditPropertyPage'
import SearchPage from './modules/property/pages/SearchPage'
import StudentDashboard from './modules/dashboard/pages/StudentDashboard'
import LandlordDashboard from './modules/dashboard/pages/LandlordDashboard'
import BookingsPage from './modules/booking/pages/BookingsPage'
import MessagesPage from './modules/messaging/pages/MessagesPage'
import ProfilePage from './modules/profile/pages/ProfilePage'
import FavoritesPage from './modules/favorites/pages/FavoritesPage'
import NotificationsPage from './modules/notifications/pages/NotificationsPage'
import ForgotPasswordPage from './modules/auth/pages/ForgotPasswordPage'
import ResetPasswordPage from './modules/auth/pages/ResetPasswordPage'
import NotFoundPage from './shared/pages/NotFoundPage'
import AnimatedPage from './shared/components/AnimatedPage'
import UserProfilePage from './modules/profile/pages/UserProfilePage'

const PrivateRoute = ({ children, role }) => {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="spinner-overlay">
      <div className="spinner-border" style={{ color: 'var(--primary)' }} />
    </div>
  )
  if (!user) return <Navigate to="/login" />
  if (role && user.role !== role) return <Navigate to="/" />
  return children
}

function AppRoutes() {
  const location = useLocation()

  return (
    <>
      <Navbar />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>

          <Route path="/" element={<AnimatedPage><HomePage /></AnimatedPage>} />
          <Route path="/search" element={<AnimatedPage><SearchPage /></AnimatedPage>} />
          <Route path="/properties/:id" element={<AnimatedPage><PropertyDetailPage /></AnimatedPage>} />

          <Route path="/login" element={<AnimatedPage><LoginPage /></AnimatedPage>} />
          <Route path="/register" element={<AnimatedPage><RegisterPage /></AnimatedPage>} />
          <Route path="/get-started" element={<AnimatedPage><GetStartedPage /></AnimatedPage>} />

          {/* Student Routes */}
          <Route path="/student/dashboard" element={<PrivateRoute role="STUDENT"><AnimatedPage><StudentDashboard /></AnimatedPage></PrivateRoute>} />
          <Route path="/student/bookings" element={<PrivateRoute role="STUDENT"><AnimatedPage><BookingsPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/student/favorites" element={<PrivateRoute role="STUDENT"><AnimatedPage><FavoritesPage /></AnimatedPage></PrivateRoute>} />

          {/* Landlord Routes */}
          <Route path="/landlord/dashboard" element={<PrivateRoute role="LANDLORD"><AnimatedPage><LandlordDashboard /></AnimatedPage></PrivateRoute>} />
          <Route path="/landlord/properties/new" element={<PrivateRoute role="LANDLORD"><AnimatedPage><AddPropertyPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/landlord/properties/:id/edit" element={<PrivateRoute role="LANDLORD"><AnimatedPage><EditPropertyPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/landlord/bookings" element={<PrivateRoute role="LANDLORD"><AnimatedPage><BookingsPage landlord /></AnimatedPage></PrivateRoute>} />

          {/* Shared Authenticated Routes */}
          <Route path="/messages" element={<PrivateRoute><AnimatedPage><MessagesPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><AnimatedPage><ProfilePage /></AnimatedPage></PrivateRoute>} />
          <Route path="/notifications" element={<PrivateRoute><AnimatedPage><NotificationsPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/users/:userId/profile" element={<PrivateRoute><AnimatedPage><UserProfilePage /></AnimatedPage></PrivateRoute>} />

          {/* Public Fallbacks */}
          <Route path="/forgot-password" element={<AnimatedPage><ForgotPasswordPage /></AnimatedPage>} />
          <Route path="/reset-password" element={<AnimatedPage><ResetPasswordPage /></AnimatedPage>} />
          <Route path="*" element={<AnimatedPage><NotFoundPage /></AnimatedPage>} />

        </Routes>
      </AnimatePresence>
      <ToastContainer position="bottom-right" autoClose={3000} theme="colored" />
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
