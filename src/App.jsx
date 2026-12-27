
import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './layout';
import { ThemeProvider } from './context/themeContext';
import { HelmetProvider } from 'react-helmet-async';
import { AdminAuthProvider, useAdminAuth, getDefaultAdminRoute } from './context/AdminAuthContext';
import ProtectedRoute from './Components/Admin/ProtectedRoute';

const AdminHomeRedirect = () => {
  const { admin, loading } = useAdminAuth();
  if (loading) return null;
  if (!admin) return <Navigate to="/admin/login" replace />;
  return <Navigate to={getDefaultAdminRoute(admin)} replace />;
};

const Home = lazy(() => import('./pages/home'));
const Achievement = lazy(() => import('./pages/Achievement').then(m => ({ default: m.Achievement })));
const TeamPage = lazy(() => import('./pages/meetTheTeam'));
const About = lazy(() => import('./pages/about'));
const Projects = lazy(() => import('./pages/projects'));
const RegistrationForm = lazy(() => import('./pages/Registration'));
const UpcomingEvents = lazy(() => import('./pages/UpcomingEvents'));
const EventRegistration = lazy(() => import('./pages/EventRegistration'));
const Avenue = lazy(() => import('./Components/Avenue').then(m => ({ default: m.Avenue })));
const SaaFineTable = lazy(() => import('./Components/Admin/SaaFineTable'));
const FeedBack = lazy(() => import('./Components/Feedback/FeedBack'));
const AttendanceAdmin = lazy(() => import('./pages/AttendanceAdmin'));

// Admin pages (outside main Layout — no navbar/footer)
const AdminLogin = lazy(() => import('./pages/Admin/Login'));
const AdminDashboard = lazy(() => import('./pages/Admin/Dashboard'));
const HrdDashboard = lazy(() => import('./pages/Admin/HrdDashboard'));
const AdminCreateEvent = lazy(() => import('./pages/Admin/CreateEvent'));
const AdminEditEvent = lazy(() => import('./pages/Admin/EditEvent'));
const AdminRoleManager = lazy(() => import('./pages/Admin/RoleManager'));
const AdminTechDashboard = lazy(() => import('./pages/Admin/TechDashboard'));
const AdminPoaReports = lazy(() => import('./pages/Admin/PoaReports'));
const AdminCalendar = lazy(() => import('./pages/Admin/CalendarPage'));
const AdminBudget = lazy(() => import('./pages/Admin/BudgetTracker'));
const AdminMessages = lazy(() => import('./pages/Admin/MessagesPage'));
const TechnicalDashboard = lazy(() => import('./pages/Admin/TechnicalDashboard'));
const AdminChangePassword = lazy(() => import('./pages/Admin/ChangePassword'));
const MemberPortal = lazy(() => import('./pages/MemberPortal'));

import ScrollToTop from './Components/ScrollToTop';

function App() {
  useEffect(() => {
    // Coldstart RotoBot if configured (RctcetBackend is woken by /api/events below)
    const chatbotUrl = import.meta.env.VITE_CHATBOT_API_URL;
    if (chatbotUrl) {
      fetch(`${chatbotUrl}/activate`)
        .then(() => console.log('RotoBot wake-up initiated'))
        .catch(() => {});
    }

    // Global Prefetch for Events — populates cache before user navigates to /events
    const backendUrl = import.meta.env.VITE_API_BASE_URL;
    if (backendUrl) {
      fetch(`${backendUrl}/api/events`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            sessionStorage.setItem('rctcet_events', JSON.stringify(data));
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const prefetch = () => {
      import('./pages/about');
      import('./pages/projects');
      import('./pages/UpcomingEvents');
      import('./pages/meetTheTeam');
      import('./pages/Achievement');
      import('./Components/Avenue');
      import('./pages/Registration');
      import('./pages/Admin/Login');
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetch, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(prefetch, 1500);
    return () => clearTimeout(timer);
  }, []);

  const Loader = (
    <div className="flex h-screen w-full items-center justify-center p-4">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <HelmetProvider>
      <ThemeProvider>
        <AdminAuthProvider>
          <Router basename="/">
            <ScrollToTop />
            <Suspense fallback={Loader}>
              <Routes>
                {/* ── Unified Login & Member Portal (outside Layout) ── */}
                <Route path="/login" element={<AdminLogin />} />
                <Route path="/member" element={<ProtectedRoute requireActiveMember={true}><MemberPortal /></ProtectedRoute>} />
                <Route path="/member/*" element={<ProtectedRoute requireActiveMember={true}><MemberPortal /></ProtectedRoute>} />

                {/* ── Admin routes (no Layout wrapper, synchronized with backend RBAC permissions) ── */}
                <Route path="/admin" element={<AdminHomeRedirect />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<ProtectedRoute requiredPermission="events:manage"><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/change-password" element={<ProtectedRoute allowAuthenticated={true}><AdminChangePassword /></ProtectedRoute>} />
                <Route path="/admin/create-event" element={<ProtectedRoute requiredPermission="events:manage"><AdminCreateEvent /></ProtectedRoute>} />
                <Route path="/admin/edit-event/:eventId" element={<ProtectedRoute requiredPermission="events:manage"><AdminEditEvent /></ProtectedRoute>} />
                <Route path="/admin/attendance" element={<ProtectedRoute requiredPermission="attendance:write"><AttendanceAdmin /></ProtectedRoute>} />
                <Route path="/admin/hrd-dashboard" element={<ProtectedRoute allowAuthenticated={true}><HrdDashboard /></ProtectedRoute>} />
                <Route path="/admin/attendance-log" element={<ProtectedRoute allowAuthenticated={true}><HrdDashboard /></ProtectedRoute>} />
                <Route path="/admin/saa-fine" element={<ProtectedRoute requiredPermission="saa:fines:read"><SaaFineTable /></ProtectedRoute>} />
                <Route path="/saa-fine" element={<ProtectedRoute requiredPermission="saa:fines:read"><SaaFineTable /></ProtectedRoute>} />
                <Route path="/admin/roles" element={<ProtectedRoute requiredPermission="roles:manage"><AdminRoleManager /></ProtectedRoute>} />
                <Route path="/admin/system" element={<ProtectedRoute requiredPermission="system:diagnostics:read"><AdminTechDashboard /></ProtectedRoute>} />
                <Route path="/admin/poa-reports" element={<ProtectedRoute allowAuthenticated={true}><AdminPoaReports /></ProtectedRoute>} />
                <Route path="/admin/calendar" element={<ProtectedRoute allowAuthenticated={true}><AdminCalendar /></ProtectedRoute>} />
                <Route path="/admin/budget" element={<ProtectedRoute requiredPermission="finance:read"><AdminBudget /></ProtectedRoute>} />
                <Route path="/admin/messages" element={<ProtectedRoute requiredPermission="contact:read"><AdminMessages /></ProtectedRoute>} />
                <Route path="/admin/technical/inside" element={<TechnicalDashboard />} />

                {/* ── Public routes (with Layout) ── */}
                <Route path="/" element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="projects" element={<Projects />} />
                  <Route path="about" element={<About />} />
                  {/* club hub start */}
                  <Route path="avenue" element={<Avenue />} />
                  <Route path="achievement" element={<Achievement />} />
                  <Route path="meet-the-team" element={<TeamPage />} />
                  <Route path="feedback" element={<FeedBack />} />
                  {/* club hub finish */}
                  <Route path="join" element={<RegistrationForm />} />
                  <Route path="events" element={<UpcomingEvents />} />
                  <Route path="event/:eventId" element={<EventRegistration />} />
                </Route>
              </Routes>
            </Suspense>
          </Router>
        </AdminAuthProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}

export default App;
