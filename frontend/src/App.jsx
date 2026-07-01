import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useNavigate, useLocation, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import socket from './socket';

// Lazy load pages for lightning fast initial load
// Primary Volunteer Nodes - Eager load for zero-latency jurisdictional switching
import VolunteerDashboard from './pages/VolunteerDashboard';
import Achievements from './pages/Achievements';
import VolunteerChat from './pages/VolunteerChat';

// Support Tactical Nodes - Lazy load for performance optimization
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Report = lazy(() => import('./pages/Report'));
const Donate = lazy(() => import('./pages/Donate'));
const SuperAdmin = lazy(() => import('./pages/SuperAdmin'));
const TeamLeadDashboard = lazy(() => import('./pages/TeamLeadDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const TeamLeadLogin = lazy(() => import('./pages/TeamLeadLogin'));
const AdminChat = lazy(() => import('./pages/AdminChat'));
const QrUpload = lazy(() => import('./pages/QrUpload'));
const SuperAdminLogin = lazy(() => import('./pages/SuperAdminLogin'));
const SpecialCare = lazy(() => import('./pages/SpecialCare'));
const MissionMonitor = lazy(() => import('./pages/MissionMonitor'));
const CreateAdmin = lazy(() => import('./pages/CreateAdmin'));
const AdminSquad = lazy(() => import('./pages/AdminSquad'));
const TeamLeadSquad = lazy(() => import('./pages/TeamLeadSquad'));
const Settings = lazy(() => import('./pages/Settings'));
const About = lazy(() => import('./pages/About'));

// Loading Fallback for Suspense
const LoadingScreen = () => (
  <div className="h-screen w-full flex flex-col items-center justify-center bg-[#F5F8F5]">
    <div className="h-10 w-10 border-4 border-[#2D6B2D] border-t-transparent rounded-full animate-spin mb-4"></div>
    <p className="text-[#2D6B2D] text-[10px] font-black uppercase tracking-[0.4em]">Optimizing Interface...</p>
  </div>
);
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import axios from 'axios';

const CommandChat = lazy(() => import('./pages/CommandChat'));

function AppContent() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Dashboard path check - Exclude all login portals
  const isDashboardPath = (
    location.pathname.startsWith('/volunteer') ||
    location.pathname.startsWith('/super-admin') ||
    location.pathname.startsWith('/team-lead') ||
    location.pathname.startsWith('/admin')
  ) && !['/admin-login', '/team-lead-login', '/super-admin-login', '/login', '/volunteer-signup'].includes(location.pathname) && !!user;

  // Notification State with Persistence
  const [unreadCounts, setUnreadCounts] = useState(() => {
    try {
      const saved = localStorage.getItem('_unread_counts');
      const parsed = saved ? JSON.parse(saved) : {};
      return {
        admin: parsed.admin || 0,
        squad: parsed.squad || 0,
        specialCare: parsed.specialCare || 0
      };
    } catch {
      return { admin: 0, squad: 0, specialCare: 0 };
    }
  });

  // Unique ID tracker to prevent double-counting
  const processedRef = useRef(new Set());
  const pathnameRef = useRef(location.pathname);

  // Sync pathnameRef
  useEffect(() => {
    pathnameRef.current = location.pathname;
  }, [location.pathname]);

  // Track and persist unread counts
  useEffect(() => {
    localStorage.setItem('_unread_counts', JSON.stringify(unreadCounts));
  }, [unreadCounts]);

  // Clear unread counts on navigation
  useEffect(() => {
    const path = location.pathname;
    if (path.includes('/command-chat')) {
      setUnreadCounts(prev => ({ ...prev, admin: 0 }));
    }
    if (path.endsWith('/chat')) {
      setUnreadCounts(prev => ({ ...prev, squad: 0 }));
    }
    if (path.includes('/special-care')) {
      setUnreadCounts(prev => ({ ...prev, specialCare: 0 }));
      localStorage.setItem('_special_care_last_seen', new Date().toISOString());
    }
  }, [location.pathname]);

  // Global Presence & Notification Listeners
  useEffect(() => {
    if (!user?._id) return;

    // Join rooms for notifications
    const joinRooms = async () => {
      // 1. Join Personal Presence
      socket.emit('join_personal', user._id.toString());

      // 2. Join Admin/Command Chat for notifications (if TL or Admin)
      if (['admin', 'superadmin', 'team_lead'].includes(user.role)) {
        socket.emit('join_command_chat', {
          userId: user._id,
          name: user.name,
          role: user.role
        });
      }

      // 3. Join Squad & Special Care for notifications
      const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };

      // Fetch Squad Chat (Silent if fail)
      axios.get('http://localhost:5000/api/squads/my-squad', config)
        .then(res => {
          if (res.data) {
            socket.emit('join_volunteer_chat', {
              userId: user._id,
              name: user.name,
              role: user.role,
              squadId: res.data._id
            });
          }
        })
        .catch(() => { });

      // Fetch Special Care Initial Count (Only count NEW ones since last visit)
      axios.get('http://localhost:5000/api/complaints/special-care', config)
        .then(res => {
          if (res.data) {
            const lastSeen = localStorage.getItem('_special_care_last_seen') || '1970-01-01';
            const newTasks = res.data.filter(t => new Date(t.createdAt) > new Date(lastSeen));

            if (!pathnameRef.current.includes('/special-care')) {
              setUnreadCounts(prev => ({ ...prev, specialCare: newTasks.length }));
            }
          }
        })
        .catch(() => { });
    };

    joinRooms();

    const handleAdminMsg = (msg) => {
      if (msg._id && processedRef.current.has(msg._id)) return;
      if (msg._id) processedRef.current.add(msg._id);

      if (!pathnameRef.current.includes('/command-chat') && msg.senderId !== user._id) {
        setUnreadCounts(prev => ({ ...prev, admin: prev.admin + 1 }));
      }
    };

    const handleSquadMsg = (msg) => {
      if (msg._id && processedRef.current.has(msg._id)) return;
      if (msg._id) processedRef.current.add(msg._id);

      if (!pathnameRef.current.endsWith('/chat') && msg.senderId !== user._id) {
        setUnreadCounts(prev => ({ ...prev, squad: prev.squad + 1 }));
      }
    };

    const handleNewComplaint = (complaint) => {
      if (complaint.isSpecialCare && !pathnameRef.current.includes('/special-care')) {
        setUnreadCounts(prev => {
          // Double check if we navigated during the event
          if (pathnameRef.current.includes('/special-care')) return { ...prev, specialCare: 0 };
          return { ...prev, specialCare: prev.specialCare + 1 };
        });
      }
    };

    socket.on('command_chat_message', handleAdminMsg);
    socket.on('admin_chat_message', handleAdminMsg);
    socket.on('volunteer_chat_message', handleSquadMsg);
    socket.on('new_complaint', handleNewComplaint);

    socket.on('connect', joinRooms);

    return () => {
      socket.off('connect', joinRooms);
      socket.off('command_chat_message', handleAdminMsg);
      socket.off('admin_chat_message', handleAdminMsg);
      socket.off('volunteer_chat_message', handleSquadMsg);
      socket.off('new_complaint', handleNewComplaint);
    };
  }, [user?._id]);

  // Logout if user leaves their dashboard area
  useEffect(() => {
    const authPages = ['/login', '/volunteer-signup', '/admin-login', '/team-lead-login', '/super-admin-login', '/'];
    if (user && !isDashboardPath && !authPages.includes(location.pathname)) {
      console.log("Leaving dashboard area - Logging out...");
      logout();
    }
  }, [location.pathname, user, isDashboardPath, logout]);

  return (
    <div className="flex h-screen bg-[var(--half-white)] overflow-hidden relative">
      {/* Sidebar only on dashboard paths */}
      {isDashboardPath && user && (
        <Sidebar
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          onClose={() => setSidebarOpen(false)}
          unreadCounts={unreadCounts}
        />
      )}

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-w-0 h-full min-h-0 transition-all duration-200 ease-in-out ${isDashboardPath && user ? (sidebarOpen ? 'lg:ml-64' : 'lg:ml-20') : 'ml-0'}`}>
        <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} isSidebarOpen={sidebarOpen} />

        <main className="flex-1 relative overflow-y-auto overflow-x-hidden custom-scrollbar">
          <Suspense fallback={<LoadingScreen />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/volunteer-signup" element={<Register />} />
              <Route path="/report" element={<Report />} />
              <Route path="/donate" element={<Donate />} />
              <Route path="/volunteer" element={<VolunteerDashboard onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} isSidebarOpen={sidebarOpen} />} />
              <Route path="/volunteer/chat" element={user && (user.role === 'volunteer' || user.role === 'team_lead') ? <VolunteerChat /> : <Login />} />
              <Route path="/volunteer/achievements" element={user && (user.role === 'volunteer' || user.role === 'team_lead') ? <Achievements /> : <Login />} />
              <Route path="/team-lead-login" element={<TeamLeadLogin />} />
              <Route path="/team-lead" element={user && (user.role === 'team_lead' || user.role === 'admin') ? <TeamLeadDashboard /> : <TeamLeadLogin />} />
              <Route path="/team-lead/squad" element={user && (user.role === 'team_lead' || user.role === 'admin') ? <TeamLeadSquad /> : <TeamLeadLogin />} />
              <Route path="/team-lead/command-chat" element={user && user.role === 'team_lead' ? <CommandChat /> : <TeamLeadLogin />} />
              <Route path="/admin-login" element={<AdminLogin />} />
              <Route path="/admin" element={user && user.role === 'admin' ? <AdminDashboard /> : <AdminLogin />} />
              <Route path="/admin/command-chat" element={user && (user.role === 'admin' || user.role === 'superadmin') ? <CommandChat /> : <AdminLogin />} />
              <Route path="/admin/squad" element={user && user.role === 'admin' ? <AdminSquad /> : <AdminLogin />} />
              <Route path="/super-admin-login" element={<SuperAdminLogin />} />
              <Route path="/super-admin" element={user && user.role === 'superadmin' ? <SuperAdmin /> : <SuperAdminLogin />} />
              <Route path="/super-admin/command-chat" element={user && user.role === 'superadmin' ? <CommandChat /> : <SuperAdminLogin />} />
              <Route path="/super-admin/qr-upload" element={<QrUpload />} />
              <Route path="/super-admin/create-admin" element={<CreateAdmin />} />

              {/* Special Care Units for Volunteers and TLs */}
              <Route path="/volunteer/special-care" element={user && (user.role === 'volunteer' || user.role === 'team_lead') ? <SpecialCare /> : <Login />} />
              <Route path="/team-lead/special-care" element={user && user.role === 'team_lead' ? <SpecialCare /> : <TeamLeadLogin />} />

              {/* Admin Monitoring Hubs */}
              <Route path="/admin/monitoring" element={user && user.role === 'admin' ? <MissionMonitor /> : <AdminLogin />} />
              <Route path="/super-admin/monitoring" element={user && user.role === 'superadmin' ? <MissionMonitor /> : <SuperAdminLogin />} />

              {/* Settings Routes for all roles */}
              <Route path="/volunteer/settings" element={user ? <Settings /> : <Login />} />
              <Route path="/admin/settings" element={user && (user.role === 'admin' || user.role === 'superadmin') ? <Settings /> : <AdminLogin />} />
              <Route path="/team-lead/settings" element={user && (user.role === 'team_lead' || user.role === 'admin') ? <Settings /> : <TeamLeadLogin />} />
              <Route path="/super-admin/settings" element={user && user.role === 'superadmin' ? <Settings /> : <SuperAdminLogin />} />

              {/* About Pages Portals */}
              <Route path="/volunteer/about" element={user ? <About /> : <Login />} />
              <Route path="/team-lead/about" element={user ? <About /> : <TeamLeadLogin />} />
              <Route path="/admin/about" element={user ? <About /> : <AdminLogin />} />
              <Route path="/super-admin/about" element={user ? <About /> : <SuperAdminLogin />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
