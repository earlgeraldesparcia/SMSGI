import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, EyeOff, Eye, Shield } from 'lucide-react';
import { api } from '../lib/api';

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem('remembered_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);
  
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminError, setAdminError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    
    try {
      const { data, error } = await api.signIn(email, password);
      if (error) {
        setErrorMsg(error.message);
      } else if (data?.user) {
        if (rememberMe) {
          localStorage.setItem('remembered_email', email);
        } else {
          localStorage.removeItem('remembered_email');
        }
        navigate('/');
      }
    } catch (err: any) {
      setErrorMsg('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!email) {
      setErrorMsg('Please enter your school email first to reset your password.');
      return;
    }
    
    setLoading(true);
    setErrorMsg('');
    const { error } = await api.resetPassword(email);
    setLoading(false);
    
    if (error) {
      setErrorMsg(error.message);
    } else {
      alert('Password reset link sent to your email.');
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white font-sans">
      {/* Left Panel */}
      <div className="hidden lg:flex w-1/2 bg-[#12243e] flex-col justify-center items-center relative overflow-hidden px-16">
        {/* Background Image Layer */}
        <div 
          className="absolute inset-0 z-0 opacity-50 bg-[url('/SMS-image.jpg')] bg-cover bg-center"
        />

        <div className="w-full max-w-lg space-y-6 z-10 -mt-20">
          <div className="flex items-center gap-4">
            <img src="/logo.png" alt="SMS-Girlstown Logo" className="w-14 h-14 object-contain bg-white/10 p-2 rounded-xl backdrop-blur-sm border border-white/20 shadow-lg" />
            <span className="text-2xl font-semibold text-white leading-tight drop-shadow-md">
              Sisters of Mary<br/>School-Girlstown, Inc.
            </span>
          </div>
          
          <h1 className="text-[3.5rem] font-bold text-white leading-tight drop-shadow-lg">
            School IT
          </h1>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-[440px] bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-gray-100 p-10">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-gray-900">Technician Login</h2>
            {errorMsg && <p className="text-red-500 text-sm mt-3 font-medium bg-red-50 p-2 rounded">{errorMsg}</p>}
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <div className="relative">
                <Mail className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="email" 
                  placeholder="School Email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 placeholder:text-gray-400 font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="relative">
                <Lock className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 placeholder:text-gray-400 font-medium"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center pb-2">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 accent-[#2c63c2]"
                />
                <span className="text-sm font-medium text-gray-600 group-hover:text-gray-800 transition-colors">Remember me</span>
              </label>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-[#2c63c2] hover:bg-[#2552a4] disabled:opacity-70 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors shadow-sm text-[15px]"
            >
              {loading ? 'Logging In...' : 'Log In'}
            </button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-4 text-sm font-medium">
            <a href="#" onClick={handleForgotPassword} className="text-[#2c63c2] hover:underline">
              Forgot Password?
            </a>
            <div className="text-gray-600 flex flex-col items-center gap-3">
              <span>Need an Account? <a href="#" className="text-[#2c63c2] hover:underline">Contact IT Admin</a></span>
              <div className="w-8 h-px bg-gray-200"></div>
              <button 
                onClick={() => setShowAdminModal(true)}
                className="text-[#2c63c2] hover:underline flex items-center gap-1.5 font-semibold bg-blue-50 px-4 py-2 rounded-lg"
              >
                 <Shield className="w-4 h-4" /> Admin Portal Access
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Admin Access Required</h3>
            <p className="text-sm text-gray-500 mb-6">Please enter the superadmin credential to access the Admin Portal.</p>
            
            <form onSubmit={async (e) => {
              e.preventDefault();
              setAdminError('');
              const { data, error } = await api.signIn(adminEmail, adminPasscode);
              if (error) {
                setAdminError(error.message);
              } else if (data?.user) {
                navigate('/admin');
              }
            }}>
              {adminError && <p className="text-red-500 text-sm mb-3 font-medium bg-red-50 p-2 rounded">{adminError}</p>}
              <div className="relative mb-3">
                <Mail className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="email"
                  placeholder="Superadmin Email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 font-medium"
                />
              </div>
              <div className="relative mb-4">
                <Lock className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="password"
                  placeholder="Superadmin Password"
                  required
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#2c63c2]/30 focus:border-[#2c63c2] text-sm text-gray-800 font-medium"
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button 
                  type="button"
                  onClick={() => {
                    setShowAdminModal(false);
                    setAdminPasscode('');
                    setAdminError('');
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#2c63c2] hover:bg-[#2552a4] rounded-lg transition-colors"
                >
                  Access Portal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
