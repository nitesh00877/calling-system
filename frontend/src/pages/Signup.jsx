import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Phone, Eye, EyeOff, Loader2, Mail, Building2, User, Key, Hash, CheckCircle2, ArrowRight } from 'lucide-react';
import { authAPI } from '../services/api';

export default function Signup() {
  const navigate = useNavigate();
  const [role, setRole] = useState('admin'); // 'admin' or 'agent'
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');

  // Form State
  const [form, setForm] = useState({
    // Admin registration fields
    companyName: '',
    companyEmail: '',
    companyPhone: '',
    adminName: '',
    adminEmail: '',
    adminPassword: '',
    confirmAdminPassword: '',
    
    // Agent registration fields
    companyId: '',
    agentName: '',
    agentEmail: '',
    agentPassword: '',
    confirmAgentPassword: '',
    extension: '',
  });

  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  // Fetch active companies on mount
  useEffect(() => {
    const loadCompanies = async () => {
      try {
        const res = await authAPI.getCompanies();
        setCompanies(res.data);
      } catch (err) {
        console.error('Error fetching companies list:', err);
      }
    };
    loadCompanies();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Field and Password Match Validation
    if (role === 'admin') {
      if (form.adminPassword !== form.confirmAdminPassword) {
        setError('Passwords do not match');
        setLoading(false);
        return;
      }
      if (form.adminPassword.length < 6) {
        setError('Password must be at least 6 characters');
        setLoading(false);
        return;
      }
      
      const payload = {
        role: 'admin',
        companyName: form.companyName,
        companyEmail: form.companyEmail,
        companyPhone: form.companyPhone,
        adminName: form.adminName,
        adminEmail: form.adminEmail,
        adminPassword: form.adminPassword,
      };

      try {
        const res = await authAPI.register(payload);
        setRegisteredEmail(form.adminEmail);
        setSuccessMsg(res.data.message || 'Account created successfully!');
        setSuccess(true);
      } catch (err) {
        setError(err.response?.data?.error || 'Registration failed. Please try again.');
      } finally {
        setLoading(false);
      }
    } else {
      if (form.agentPassword !== form.confirmAgentPassword) {
        setError('Passwords do not match');
        setLoading(false);
        return;
      }
      if (form.agentPassword.length < 6) {
        setError('Password must be at least 6 characters');
        setLoading(false);
        return;
      }
      if (!form.companyId) {
        setError('Please select your company');
        setLoading(false);
        return;
      }

      const payload = {
        role: 'agent',
        companyId: form.companyId,
        name: form.agentName,
        email: form.agentEmail,
        password: form.agentPassword,
        extension: form.extension,
      };

      try {
        const res = await authAPI.register(payload);
        setRegisteredEmail(form.agentEmail);
        setSuccessMsg(res.data.message || 'Account created successfully!');
        setSuccess(true);
      } catch (err) {
        setError(err.response?.data?.error || 'Registration failed. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="mb-8">
            <div className="inline-flex w-14 h-14 bg-primary-500 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-primary-500/20">
              <Phone size={26} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">TeleCRM</h1>
            <p className="text-gray-500 text-sm mt-1">Verification Required</p>
          </div>

          <div className="card p-8 flex flex-col items-center justify-center relative overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 bg-primary-500/10 text-primary-400 rounded-2xl flex items-center justify-center border border-primary-500/20 shadow-lg mb-6">
              <Mail size={32} className="animate-pulse" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Check your email</h2>
            <p className="text-gray-400 text-sm mb-4 px-2">
              We have sent a verification link to <span className="text-primary-400 font-semibold">{registeredEmail}</span>.
            </p>
            <div className="bg-primary-500/5 border border-primary-500/10 text-primary-300 text-xs py-3 px-4 rounded-lg mb-6 text-left w-full space-y-1">
              <p className="font-semibold text-white">Next Steps:</p>
              <p>1. Open the activation email in your inbox.</p>
              <p>2. Click the verification button inside the email.</p>
              <p>3. Once activated, return here to sign in.</p>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="btn-primary w-full justify-center py-2.5 px-4 rounded-xl flex items-center gap-2"
            >
              Back to Sign In
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 bg-primary-500 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-primary-500/20">
            <Phone size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">TeleCRM</h1>
          <p className="text-gray-500 text-sm mt-1">Get Started Today</p>
        </div>

        <div className="card p-6 md:p-8">
          <h2 className="text-lg font-bold text-white mb-2">Create your account</h2>
          <p className="text-gray-500 text-xs mb-6">Please select your role below to complete registration.</p>

          {/* Role selector tabs */}
          <div className="grid grid-cols-2 gap-2 bg-gray-800/50 p-1.5 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => handleRoleChange('admin')}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-all ${
                role === 'admin'
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Administrator (New Company)
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('agent')}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-all ${
                role === 'agent'
                  ? 'bg-primary-500 text-white shadow-md'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Agent (Existing Company)
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-2.5 rounded-lg mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {role === 'admin' ? (
              // Admin Form Fields
              <>
                <div className="border-b border-gray-800/80 pb-4 mb-4">
                  <h3 className="text-xs font-semibold text-primary-400 uppercase tracking-wider mb-3">1. Company Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 font-medium block mb-1.5">Company Name</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Building2 size={14} /></span>
                        <input
                          type="text" name="companyName" className="input pl-9" placeholder="Acme Corporation" required
                          value={form.companyName} onChange={handleChange}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 font-medium block mb-1.5">Company Email</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Mail size={14} /></span>
                        <input
                          type="email" name="companyEmail" className="input pl-9" placeholder="info@acme.com" required
                          value={form.companyEmail} onChange={handleChange}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="text-xs text-gray-400 font-medium block mb-1.5">Company Phone</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Phone size={14} /></span>
                      <input
                        type="text" name="companyPhone" className="input pl-9" placeholder="9876543210" required
                        value={form.companyPhone} onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-primary-400 uppercase tracking-wider mb-3">2. Administrator Credentials</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-gray-400 font-medium block mb-1.5">Full Name</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><User size={14} /></span>
                        <input
                          type="text" name="adminName" className="input pl-9" placeholder="John Doe" required
                          value={form.adminName} onChange={handleChange}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 font-medium block mb-1.5">Admin Email Address</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Mail size={14} /></span>
                        <input
                          type="email" name="adminEmail" className="input pl-9" placeholder="john.doe@acme.com" required
                          value={form.adminEmail} onChange={handleChange}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-gray-400 font-medium block mb-1.5">Password</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Key size={14} /></span>
                          <input
                            type={showPwd ? 'text' : 'password'} name="adminPassword" className="input pl-9 pr-10" placeholder="••••••••" required
                            value={form.adminPassword} onChange={handleChange}
                          />
                          <button type="button" onClick={() => setShowPwd(!showPwd)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                            {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="text-xs text-gray-400 font-medium block mb-1.5">Confirm Password</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Key size={14} /></span>
                          <input
                            type={showConfirmPwd ? 'text' : 'password'} name="confirmAdminPassword" className="input pl-9 pr-10" placeholder="••••••••" required
                            value={form.confirmAdminPassword} onChange={handleChange}
                          />
                          <button type="button" onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                            {showConfirmPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              // Agent Form Fields
              <>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-400 font-medium block mb-1.5">Select Company</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Building2 size={14} /></span>
                      <select
                        name="companyId" className="select pl-9" required
                        value={form.companyId} onChange={handleChange}
                      >
                        <option value="">-- Choose Company --</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 font-medium block mb-1.5">Agent Full Name</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><User size={14} /></span>
                        <input
                          type="text" name="agentName" className="input pl-9" placeholder="Sarah Smith" required
                          value={form.agentName} onChange={handleChange}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 font-medium block mb-1.5">SIP Extension</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Hash size={14} /></span>
                        <input
                          type="text" name="extension" className="input pl-9" placeholder="1002" required
                          value={form.extension} onChange={handleChange}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-medium block mb-1.5">Email Address</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Mail size={14} /></span>
                      <input
                        type="email" name="agentEmail" className="input pl-9" placeholder="sarah@acme.com" required
                        value={form.agentEmail} onChange={handleChange}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 font-medium block mb-1.5">Password</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Key size={14} /></span>
                        <input
                          type={showPwd ? 'text' : 'password'} name="agentPassword" className="input pl-9 pr-10" placeholder="••••••••" required
                          value={form.agentPassword} onChange={handleChange}
                        />
                        <button type="button" onClick={() => setShowPwd(!showPwd)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                          {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 font-medium block mb-1.5">Confirm Password</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Key size={14} /></span>
                        <input
                          type={showConfirmPwd ? 'text' : 'password'} name="confirmAgentPassword" className="input pl-9 pr-10" placeholder="••••••••" required
                          value={form.confirmAgentPassword} onChange={handleChange}
                        />
                        <button type="button" onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                          {showConfirmPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-2.5 mt-2 shadow-lg shadow-primary-500/20">
              {loading ? <><Loader2 size={14} className="animate-spin" /> Creating account...</> : 'Sign Up'}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
