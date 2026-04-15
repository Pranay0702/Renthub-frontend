import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'

import Navbar             from './components/Navbar'
import HomePage           from './pages/HomePage'
import LoginPage          from './pages/LoginPage'
import RegisterPage       from './pages/RegisterPage'
import PropertyDetailPage from './pages/PropertyDetailPage'
import StudentDashboard   from './pages/StudentDashboard'
import LandlordDashboard  from './pages/LandlordDashboard'
import AddPropertyPage    from './pages/AddPropertyPage'
import EditPropertyPage   from './pages/EditPropertyPage'
import MessagesPage       from './pages/MessagesPage'
import BookingsPage       from './pages/BookingsPage'
import GetStartedPage     from './pages/GetStartedPage'
import SearchPage         from './pages/SearchPage'
import ProfilePage        from './pages/ProfilePage'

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

const AppRoutes = () => (
  <>
    <Navbar />
    <Routes>
      <Route path="/"               element={<HomePage />} />
      <Route path="/search"         element={<SearchPage />} />
      <Route path="/get-started"    element={<GetStartedPage />} />
      <Route path="/login"          element={<LoginPage />} />
      <Route path="/register"       element={<RegisterPage />} />
      <Route path="/properties/:id" element={<PropertyDetailPage />} />
      <Route path="/student/dashboard" element={<PrivateRoute role="STUDENT"><StudentDashboard /></PrivateRoute>} />
      <Route path="/student/bookings"  element={<PrivateRoute role="STUDENT"><BookingsPage /></PrivateRoute>} />
      <Route path="/landlord/dashboard" element={<PrivateRoute role="LANDLORD"><LandlordDashboard /></PrivateRoute>} />
      <Route path="/landlord/properties/new" element={<PrivateRoute role="LANDLORD"><AddPropertyPage /></PrivateRoute>} />
      <Route path="/landlord/properties/:id/edit" element={<PrivateRoute role="LANDLORD"><EditPropertyPage /></PrivateRoute>} />
      <Route path="/landlord/bookings" element={<PrivateRoute role="LANDLORD"><BookingsPage landlord /></PrivateRoute>} />
      <Route path="/messages" element={<PrivateRoute><MessagesPage /></PrivateRoute>} />
      <Route path="/profile" element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
    <ToastContainer position="bottom-right" autoClose={3000} theme="light" />
  </>
)

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
