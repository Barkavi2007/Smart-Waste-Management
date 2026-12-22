
import { Suspense, lazy } from 'react';
import { Navigate, Routes, Route } from 'react-router-dom';
import { Home, InfoPage, HowItWorksPage, ContactPage, AuthPage, ReportForm, MyReports } from './pages';
import { ProtectedRoute, AdminRoute, CitizenRoute, Loading } from './components';
import { useAuth } from './auth';

const AdminDashboard = lazy(() => import('./AdminWorkspace'));
const CitizenDashboard = lazy(() => import('./CitizenDashboard'));

function App() {
  const { auth } = useAuth();

  return (
    <Routes>
      <Route path="/" element={auth ? <Home /> : <AuthPage />} />
      <Route path="/about" element={<InfoPage type="about" />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage register />} />

      <Route
        path="/report"
        element={
          <ProtectedRoute>
            <ReportForm />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-reports"
        element={
          <ProtectedRoute>
            <MyReports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <CitizenRoute>
            <Suspense fallback={<Loading />}>
              <CitizenDashboard />
            </Suspense>
          </CitizenRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <Suspense fallback={<Loading />}>
              <AdminDashboard />
            </Suspense>
          </AdminRoute>
        }
      />
      <Route path="*" element={<Navigate to={auth ? '/' : '/login'} replace />} />
    </Routes>
  );
}

export default App;
