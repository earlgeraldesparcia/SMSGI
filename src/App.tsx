import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from './lib/api';
import Dashboard from './pages/Dashboard';
import Workstations from './pages/Workstations';
import NewWorkstation from './pages/NewWorkstation';
import WorkstationDetails from './pages/WorkstationDetails';
import NewMaintenanceLog from './pages/NewMaintenanceLog';
import MaintenanceLogs from './pages/MaintenanceLogs';
import Checklists from './pages/Checklists';
import NewChecklist from './pages/NewChecklist';
import Reports from './pages/Reports';
import Login from './pages/Login';
import AdminPortal from './pages/AdminPortal';
import { LayoutDashboard, Monitor, Search, Bell, ClipboardList, FileText, Wrench as WrenchIcon, LogOut } from 'lucide-react';
import { Input } from './components/ui/Input';

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const isDashboard = location.pathname === '/';
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const { data } = await api.getSession();
      if (data?.session?.user) {
        setUser(data.session.user);
      } else {
        navigate('/login');
      }
      setLoading(false);
    }
    loadUser();
  }, [navigate]);

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Loading...</div>;
  }

  const firstName = user?.user_metadata?.first_name || 'Guest';
  const lastName = user?.user_metadata?.last_name || '';
  const role = user?.user_metadata?.role || 'Technician';
  const fullName = `${firstName} ${lastName}`.trim();
  const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '??';

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      {/* Sidebar */}
      <aside className="w-[280px] bg-secondary text-secondary-foreground flex flex-col shrink-0 sticky top-0 h-screen">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-10 text-primary">
            <img src="/logo.png" alt="SMS-Girlstown Logo" className="w-14 h-14 object-contain" />
            <div>
              <span className="font-bold text-xl tracking-tight text-white block leading-tight mb-2">SMS-Girlstown</span>
              <span className="text-xs text-white/50 font-mono block mt-1">School IT</span>
              <span className="text-xs text-white/50 font-mono block">Workstation Logs</span>
            </div>
          </div>
          <nav className="space-y-2">
            <Link to="/" className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-colors ${isDashboard ? 'bg-primary text-primary-foreground' : 'text-white/70 hover:text-white hover:bg-white/5'}`}>
              <LayoutDashboard className="w-5 h-5" /> Dashboard
            </Link>
            <Link to="/workstations" className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-colors ${location.pathname.startsWith('/workstation') ? 'bg-primary text-primary-foreground' : 'text-white/70 hover:text-white hover:bg-white/5'}`}>
              <Monitor className="w-5 h-5" /> Workstations
            </Link>
            <Link to="/maintenance-logs" className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-colors ${location.pathname.startsWith('/maintenance-logs') ? 'bg-primary text-primary-foreground' : 'text-white/70 hover:text-white hover:bg-white/5'}`}>
              <WrenchIcon className="w-5 h-5" /> Maintenance Logs
            </Link>
            <Link to="/checklists" className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-colors ${location.pathname.startsWith('/checklists') ? 'bg-primary text-primary-foreground' : 'text-white/70 hover:text-white hover:bg-white/5'}`}>
              <ClipboardList className="w-5 h-5" /> Checklists
            </Link>
            <Link to="/reports" className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-colors ${location.pathname.startsWith('/reports') ? 'bg-primary text-primary-foreground' : 'text-white/70 hover:text-white hover:bg-white/5'}`}>
              <FileText className="w-5 h-5" /> Reports
            </Link>
          </nav>
        </div>
        <div className="mt-auto p-6 text-sm text-white/50">
          Signed in as <span className="text-white font-medium">{fullName}</span>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 bg-background flex items-center justify-end px-10 shrink-0">
          <div className="flex items-center gap-6">
            <button className="relative text-muted-foreground hover:text-foreground transition-colors">
              <Bell className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 border-2 border-background rounded-full"></span>
            </button>
            <div className="relative w-80">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search Workstations, Serial, History..." className="pl-12 bg-white border-border h-11 rounded-full shadow-sm" />
            </div>
            <div className="relative">
              <button 
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="w-11 h-11 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all focus:outline-none uppercase"
              >
                {initials}
              </button>
              
              {isProfileOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setIsProfileOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-slate-100 py-1 z-50">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-sm font-medium text-slate-900">{fullName}</p>
                      <p className="text-xs text-slate-500">{role}</p>
                    </div>
                    <button 
                      onClick={async () => {
                        setIsProfileOpen(false);
                        await api.signOut();
                        navigate('/login');
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        
        <main className="flex-1 overflow-auto p-10 pt-4">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/workstations" element={<Workstations />} />
            <Route path="/workstation/new" element={<NewWorkstation />} />
            <Route path="/workstation/:id" element={<WorkstationDetails />} />
            <Route path="/workstation/:id/log/new" element={<NewMaintenanceLog />} />
            <Route path="/maintenance-logs" element={<MaintenanceLogs />} />
            <Route path="/maintenance-logs/new" element={<NewMaintenanceLog />} />
            <Route path="/checklists" element={<Checklists />} />
            <Route path="/checklists/new" element={<NewChecklist />} />
            <Route path="/reports" element={<Reports />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<AdminPortal />} />
        <Route path="*" element={<AppContent />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
