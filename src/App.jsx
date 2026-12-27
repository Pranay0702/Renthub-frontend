import React, { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './modules/auth/context/AuthContext'
import { ThemeProvider } from './modules/auth/context/ThemeContext'
import { FavoritesProvider } from './modules/favorites/FavoritesContext'
import { ToastContainer } from 'react-toastify'
import { AnimatePresence, LazyMotion } from 'framer-motion'

import Navbar from './shared/components/Navbar'
import ErrorBoundary from './shared/components/ErrorBoundary'
import AnimatedPage from './shared/components/AnimatedPage'
import HomePage from './modules/property/pages/HomePage'

// Each page is downloaded when it is first opened, which keeps the first load small.
// The animation code loads after the page itself
const loadAnimations = () => import('./shared/utils/animations').then((m) => m.default)

const LoginPage = lazy(() => import('./modules/auth/pages/LoginPage'))
const RegisterPage = lazy(() => import('./modules/auth/pages/RegisterPage'))
const GetStartedPage = lazy(() => import('./modules/auth/pages/GetStartedPage'))
const PropertyDetailPage = lazy(() => import('./modules/property/pages/PropertyDetailPage'))
const AddPropertyPage = lazy(() => import('./modules/property/pages/AddPropertyPage'))
const SearchPage = lazy(() => import('./modules/property/pages/SearchPage'))
const StudentDashboard = lazy(() => import('./modules/dashboard/pages/StudentDashboard'))
const LandlordDashboard = lazy(() => import('./modules/dashboard/pages/LandlordDashboard'))
const BookingsPage = lazy(() => import('./modules/booking/pages/BookingsPage'))
const MessagesPage = lazy(() => import('./modules/messaging/pages/MessagesPage'))
const ProfilePage = lazy(() => import('./modules/profile/pages/ProfilePage'))
const FavoritesPage = lazy(() => import('./modules/favorites/pages/FavoritesPage'))
const NotificationsPage = lazy(() => import('./modules/notifications/pages/NotificationsPage'))
const ForgotPasswordPage = lazy(() => import('./modules/auth/pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./modules/auth/pages/ResetPasswordPage'))
const NotFoundPage = lazy(() => import('./shared/pages/NotFoundPage'))
const UserProfilePage = lazy(() => import('./modules/profile/pages/UserProfilePage'))
const AdminDashboard = lazy(() => import('./modules/admin/pages/AdminDashboard'))
const PaymentsPage = lazy(() => import('./modules/payments/pages/PaymentsPage'))
const RoommatePage = lazy(() => import('./modules/roommate/pages/RoommatePage'))
const LeaseAgreementPage = lazy(() => import('./modules/lease/pages/LeaseAgreementPage'))
const EsewaReturnPage = lazy(() => import('./modules/payments/pages/EsewaReturnPage'))

const Spinner = () => (
  <div className="spinner-overlay">
    <div className="spinner-rh" />
  </div>
)

const PrivateRoute = ({ children, role }) => {
  const { user, signedOut } = useAuth()
  const location = useLocation()
  // After signing out, the next person starts on their own dashboard; an opened home is worth coming back to for anyone
  const comeBack = !signedOut || location.pathname.startsWith('/properties/')
  if (!user) return <Navigate to="/login" replace state={comeBack ? { from: location } : null} />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}

/** Home & Browse are for guests and students only; landlords/admins go to their dashboards */
const StudentOnlyRoute = ({ children }) => {
  const { user } = useAuth()
  if (user?.role === 'LANDLORD') return <Navigate to="/landlord/dashboard" replace />
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />
  return children
}

function AppRoutes() {
  const location = useLocation()

  return (
    <>
      <Navbar />
      <Suspense fallback={<Spinner />}>
      <LazyMotion features={loadAnimations} strict>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>

          <Route path="/" element={<StudentOnlyRoute><AnimatedPage><HomePage /></AnimatedPage></StudentOnlyRoute>} />
          <Route path="/search" element={<StudentOnlyRoute><AnimatedPage><SearchPage /></AnimatedPage></StudentOnlyRoute>} />
          <Route path="/properties/:id" element={<PrivateRoute><AnimatedPage><PropertyDetailPage /></AnimatedPage></PrivateRoute>} />

          <Route path="/login" element={<AnimatedPage><LoginPage /></AnimatedPage>} />
          <Route path="/register" element={<AnimatedPage><RegisterPage /></AnimatedPage>} />
          <Route path="/get-started" element={<AnimatedPage><GetStartedPage /></AnimatedPage>} />

          {/* Student Routes */}
          <Route path="/student/dashboard" element={<PrivateRoute role="STUDENT"><AnimatedPage><StudentDashboard /></AnimatedPage></PrivateRoute>} />
          <Route path="/student/bookings" element={<PrivateRoute role="STUDENT"><AnimatedPage><BookingsPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/student/favorites" element={<PrivateRoute role="STUDENT"><AnimatedPage><FavoritesPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/student/payments" element={<PrivateRoute role="STUDENT"><AnimatedPage><PaymentsPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/student/roommates" element={<PrivateRoute role="STUDENT"><AnimatedPage><RoommatePage /></AnimatedPage></PrivateRoute>} />
          <Route path="/payment/esewa/success" element={<PrivateRoute role="STUDENT"><AnimatedPage><EsewaReturnPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/payment/esewa/failure" element={<PrivateRoute role="STUDENT"><AnimatedPage><EsewaReturnPage failed /></AnimatedPage></PrivateRoute>} />

          {/* Landlord Routes */}
          <Route path="/landlord/dashboard" element={<PrivateRoute role="LANDLORD"><AnimatedPage><LandlordDashboard /></AnimatedPage></PrivateRoute>} />
          <Route path="/landlord/properties/new" element={<PrivateRoute role="LANDLORD"><AnimatedPage><AddPropertyPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/landlord/properties/:id/edit" element={<PrivateRoute role="LANDLORD"><AnimatedPage><AddPropertyPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/landlord/bookings" element={<PrivateRoute role="LANDLORD"><AnimatedPage><BookingsPage landlord /></AnimatedPage></PrivateRoute>} />
          <Route path="/landlord/payments" element={<PrivateRoute role="LANDLORD"><AnimatedPage><PaymentsPage landlord /></AnimatedPage></PrivateRoute>} />

          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={<PrivateRoute role="ADMIN"><AnimatedPage><AdminDashboard /></AnimatedPage></PrivateRoute>} />

          {/* Shared Authenticated Routes */}
          <Route path="/messages" element={<PrivateRoute><AnimatedPage><MessagesPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><AnimatedPage><ProfilePage /></AnimatedPage></PrivateRoute>} />
          <Route path="/notifications" element={<PrivateRoute><AnimatedPage><NotificationsPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/leases/booking/:bookingId" element={<PrivateRoute><AnimatedPage><LeaseAgreementPage /></AnimatedPage></PrivateRoute>} />
          <Route path="/users/:userId/profile" element={<PrivateRoute><AnimatedPage><UserProfilePage /></AnimatedPage></PrivateRoute>} />

          {/* Public Fallbacks */}
          <Route path="/forgot-password" element={<AnimatedPage><ForgotPasswordPage /></AnimatedPage>} />
          <Route path="/reset-password" element={<AnimatedPage><ResetPasswordPage /></AnimatedPage>} />
          <Route path="*" element={<AnimatedPage><NotFoundPage /></AnimatedPage>} />

        </Routes>
      </AnimatePresence>
      </LazyMotion>
      </Suspense>
      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        closeButton={true}
        pauseOnFocusLoss={false}
        pauseOnHover={false}
        draggable={false}
        limit={3}
        theme="colored"
        className="renthub-toast-container"
        toastClassName="renthub-toast"
        progressClassName="renthub-toast-progress"
        style={{ zIndex: 99999 }}
      />
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <FavoritesProvider>
          <BrowserRouter>
            <ErrorBoundary>
              <AppRoutes />
            </ErrorBoundary>
          </BrowserRouter>
        </FavoritesProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
