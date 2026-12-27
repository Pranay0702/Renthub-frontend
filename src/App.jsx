import React, { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './modules/auth/context/AuthContext'
import { FavoritesProvider } from './modules/favorites/FavoritesContext'
import { ToastContainer } from 'react-toastify'
import { AnimatePresence, LazyMotion } from 'framer-motion'

import Navbar from './shared/components/Navbar'
import { ConfirmProvider } from './shared/components/ConfirmProvider'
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
const VisitsPage = lazy(() => import('./modules/visits/pages/VisitsPage'))
const SavedSearchesPage = lazy(() => import('./modules/favorites/pages/SavedSearchesPage'))
const NotificationsPage = lazy(() => import('./modules/notifications/pages/NotificationsPage'))
const ForgotPasswordPage = lazy(() => import('./modules/auth/pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./modules/auth/pages/ResetPasswordPage'))
const NotFoundPage = lazy(() => import('./shared/pages/NotFoundPage'))
const UserProfilePage = lazy(() => import('./modules/profile/pages/UserProfilePage'))
const AdminDashboard = lazy(() => import('./modules/admin/pages/AdminDashboard'))
const PaymentsPage = lazy(() => import('./modules/payments/pages/PaymentsPage'))
const RoommatePage = lazy(() => import('./modules/roommate/pages/RoommatePage'))
const LeaseAgreementPage = lazy(() => import('./modules/lease/pages/LeaseAgreementPage'))
const PaymentReturnPage = lazy(() => import('./modules/payments/pages/PaymentReturnPage'))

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

/** A page that fades in. Give a role, or 'ANY' for everyone who is signed in, to keep others out. */
const page = (content, role) => {
  const animated = <AnimatedPage>{content}</AnimatedPage>
  return role ? <PrivateRoute role={role === 'ANY' ? undefined : role}>{animated}</PrivateRoute> : animated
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

          <Route path="/" element={<StudentOnlyRoute>{page(<HomePage />)}</StudentOnlyRoute>} />
          <Route path="/search" element={<StudentOnlyRoute>{page(<SearchPage />)}</StudentOnlyRoute>} />
          <Route path="/properties/:id" element={page(<PropertyDetailPage />, 'ANY')} />

          <Route path="/login" element={page(<LoginPage />)} />
          <Route path="/register" element={page(<RegisterPage />)} />
          <Route path="/get-started" element={page(<GetStartedPage />)} />

          {/* Student Routes */}
          <Route path="/student/dashboard" element={page(<StudentDashboard />, 'STUDENT')} />
          <Route path="/student/bookings" element={page(<BookingsPage />, 'STUDENT')} />
          <Route path="/student/favorites" element={page(<FavoritesPage />, 'STUDENT')} />
          <Route path="/student/visits" element={page(<VisitsPage />, 'STUDENT')} />
          <Route path="/student/saved-searches" element={page(<SavedSearchesPage />, 'STUDENT')} />
          <Route path="/student/payments" element={page(<PaymentsPage />, 'STUDENT')} />
          <Route path="/student/roommates" element={page(<RoommatePage />, 'STUDENT')} />
          <Route path="/payment/esewa/success" element={page(<PaymentReturnPage from="esewa" />, 'STUDENT')} />
          <Route path="/payment/esewa/failure" element={page(<PaymentReturnPage from="esewaFailed" />, 'STUDENT')} />
          <Route path="/payment/khalti" element={page(<PaymentReturnPage from="khalti" />, 'STUDENT')} />

          {/* Landlord Routes */}
          <Route path="/landlord/dashboard" element={page(<LandlordDashboard />, 'LANDLORD')} />
          <Route path="/landlord/properties/new" element={page(<AddPropertyPage />, 'LANDLORD')} />
          <Route path="/landlord/properties/:id/edit" element={page(<AddPropertyPage />, 'LANDLORD')} />
          <Route path="/landlord/bookings" element={page(<BookingsPage landlord />, 'LANDLORD')} />
          <Route path="/landlord/visits" element={page(<VisitsPage landlord />, 'LANDLORD')} />
          <Route path="/landlord/payments" element={page(<PaymentsPage landlord />, 'LANDLORD')} />

          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={page(<AdminDashboard />, 'ADMIN')} />

          {/* Shared Authenticated Routes */}
          <Route path="/messages" element={page(<MessagesPage />, 'ANY')} />
          <Route path="/profile" element={page(<ProfilePage />, 'ANY')} />
          <Route path="/notifications" element={page(<NotificationsPage />, 'ANY')} />
          <Route path="/leases/booking/:bookingId" element={page(<LeaseAgreementPage />, 'ANY')} />
          <Route path="/users/:userId/profile" element={page(<UserProfilePage />, 'ANY')} />

          {/* Public Fallbacks */}
          <Route path="/forgot-password" element={page(<ForgotPasswordPage />)} />
          <Route path="/reset-password" element={page(<ResetPasswordPage />)} />
          <Route path="*" element={page(<NotFoundPage />)} />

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
    <AuthProvider>
      <FavoritesProvider>
        <ConfirmProvider>
          <BrowserRouter>
            <ErrorBoundary>
              <AppRoutes />
            </ErrorBoundary>
          </BrowserRouter>
        </ConfirmProvider>
      </FavoritesProvider>
    </AuthProvider>
  )
}
