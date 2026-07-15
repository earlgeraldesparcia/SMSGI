import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Users, Mail, UserPlus, Lock, Search, MoreVertical, LogOut, Command } from 'lucide-react';
import { api, type UserProfile } from '../lib/api';

export default function AdminPortal() {
  const navigate = useNavigate();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [technicians, setTechnicians] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  
  // New user form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Technician');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function checkAuthAndLoad() {
      const { data } = await api.getSession();
      if (!data?.session?.user) {
        navigate('/login');
        return;
      }
      
      if (data.session.user.user_metadata?.role !== 'Superadmin') {
        navigate('/');
        return;
      }
      
      setCheckingAuth(false);
      setLoadingUsers(true);
      const profiles = await api.getAllProfiles();
      setTechnicians(profiles);
      setLoadingUsers(false);
    }
    checkAuthAndLoad();
  }, [navigate]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setErrorMsg('');
    
    const { data, error } = await api.signUpTechnician(email, password, firstName, lastName, role);
    
    setCreating(false);
    
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    
    alert('Technician account created successfully! User must verify their email.');
    
    // Refresh list
    const profiles = await api.getAllProfiles();
    setTechnicians(profiles);
    
    // Reset form
    setFirstName('');
    setLastName('');
    setEmail('');
    setRole('Technician');
    setPassword('');
  };

  if (checkingAuth) {
    return <div className="min-h-screen bg-gray-50/50 flex items-center justify-center font-medium text-gray-500">Verifying access...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50/50 font-sans flex flex-col">
      {/* Top Navbar */}
      <header className="h-16 bg-[#12243e] flex items-center justify-between px-6 shrink-0 shadow-md z-10">
        <div className="flex items-center gap-3">
          <div className="bg-[#2c63c2] p-1.5 rounded-lg">
            <Command className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-medium text-white tracking-tight">School IT <span className="font-light text-[#a1b3c9]">| Admin Portal</span></span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-white text-sm font-medium">
            <Shield className="w-4 h-4 text-[#4ade80]" /> System Administrator
          </div>
          <div className="w-px h-6 bg-white/20 mx-2"></div>
          <Link to="/login" className="text-[#a1b3c9] hover:text-white transition-colors flex items-center gap-2 text-sm font-medium">
            <LogOut className="w-4 h-4" /> Logout
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto p-8 grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-8 items-start">
        
        {/* Left Column: Technicians List */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Manage Technicians</h1>
            <p className="text-gray-500 mt-1">View and manage system access for IT staff.</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex flex-wrap gap-4 items-center justify-between bg-gray-50/50">
              <div className="relative w-[300px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Search technicians..." 
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 placeholder:text-gray-400"
                />
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
                <Users className="w-4 h-4" />
                {technicians.length} Total Accounts
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200">
                    <th className="p-4 font-semibold text-sm text-gray-600">Name</th>
                    <th className="p-4 font-semibold text-sm text-gray-600">Email</th>
                    <th className="p-4 font-semibold text-sm text-gray-600">Role</th>
                    <th className="p-4 font-semibold text-sm text-gray-600">Status</th>
                    <th className="p-4 font-semibold text-sm text-gray-600">Date Added</th>
                    <th className="p-4 font-semibold text-sm text-gray-600 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-500 font-medium">
                        Loading users...
                      </td>
                    </tr>
                  ) : technicians.map((tech) => (
                    <tr key={tech.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                           <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold shrink-0">
                             {tech.first_name?.[0]}{tech.last_name?.[0]}
                           </div>
                           <span className="font-medium text-gray-900 text-sm">{tech.first_name} {tech.last_name}</span>
                        </div>
                      </td>
                      <td className="p-4 text-sm text-gray-600 font-medium">{tech.email}</td>
                      <td className="p-4 text-sm text-gray-600">{tech.role}</td>
                      <td className="p-4 text-sm">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${tech.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                          {tech.status}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-gray-500 font-medium">{new Date(tech.created_at).toLocaleDateString()}</td>
                      <td className="p-4">
                        <button className="text-gray-400 hover:text-gray-800 transition-colors p-1 rounded-md hover:bg-gray-200">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!loadingUsers && technicians.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-500 font-medium">
                        No technicians found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Create Account Form */}
        <div className="bg-white rounded-xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] border border-gray-100 p-6 sticky top-8">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-4 mb-6">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-[#2c63c2]">
              <UserPlus className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Create Technician</h2>
          </div>
          
          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleCreateAccount} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">First Name</label>
                <input 
                  type="text" 
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 font-medium"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Last Name</label>
                <input 
                  type="text" 
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Assign Role</label>
              <select 
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 font-medium"
              >
                <option value="Technician">Technician</option>
                <option value="Senior Tech">Senior Tech</option>
                <option value="Contractor">Contractor</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Initial Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 font-medium"
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-1">User will be prompted to change this on first login.</p>
            </div>

            <div className="pt-4">
              <button 
                type="submit" 
                disabled={creating}
                className="w-full bg-[#2c63c2] hover:bg-[#2552a4] disabled:opacity-70 text-white font-semibold py-2.5 rounded-lg transition-colors shadow-sm text-sm"
              >
                {creating ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>

      </main>
    </div>
  );
}
