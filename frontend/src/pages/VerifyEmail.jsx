import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Loader2, CheckCircle2, XCircle, Phone, ArrowRight } from 'lucide-react';
import { authAPI } from '../services/api';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [message, setMessage] = useState('');
  
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    const triggerVerification = async () => {
      if (!token || !email) {
        setStatus('error');
        setMessage('Missing verification token or email. Please make sure you click the exact link sent to your email.');
        return;
      }

      try {
        // Trigger verification request to backend
        const res = await authAPI.verifyEmail(token, email);
        setStatus('success');
        setMessage(res.data.message || 'Your email has been verified successfully!');
      } catch (err) {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Failed to verify email. The activation link may be invalid or expired.');
      }
    };

    // Run verification with a small artificial delay for UI transition smoothness
    const delayTimer = setTimeout(() => {
      triggerVerification();
    }, 1500);

    return () => clearTimeout(delayTimer);
  }, [token, email]);

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        
        {/* Logo */}
        <div className="mb-8">
          <div className="inline-flex w-14 h-14 bg-primary-500 rounded-2xl items-center justify-center mb-4 shadow-lg shadow-primary-500/20">
            <Phone size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">TeleCRM</h1>
          <p className="text-gray-500 text-sm mt-1">Activation Portal</p>
        </div>

        {/* Verification Card */}
        <div className="card p-8 flex flex-col items-center justify-center relative overflow-hidden transition-all duration-500 animate-in zoom-in-95">
          
          {/* Status states */}
          {status === 'verifying' && (
            <div className="space-y-5 py-6">
              <div className="relative flex justify-center">
                <div className="absolute w-16 h-16 rounded-full border-2 border-primary-500/20 animate-ping duration-1000" />
                <Loader2 className="animate-spin text-primary-500 relative" size={48} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Verifying Account</h2>
                <p className="text-gray-400 text-sm mt-1.5 px-6">
                  Please wait a moment while we verify your email address and activate your credentials...
                </p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-6 py-4 animate-in fade-in duration-500">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-green-500/10 text-green-400 rounded-2xl flex items-center justify-center border border-green-500/20 shadow-lg shadow-green-500/10">
                  <CheckCircle2 size={36} className="animate-bounce" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-white">Account Activated!</h2>
                <p className="text-green-400/90 text-sm font-medium px-4">
                  {message}
                </p>
                <p className="text-gray-500 text-xs px-6 pt-1">
                  You can now log in to the dashboard and start broadcasting campaigns.
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={() => navigate('/login')}
                  className="btn-primary w-full justify-center py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-lg shadow-primary-500/20 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Go to Sign In
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-6 py-4 animate-in fade-in duration-500">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-red-500/10 text-red-400 rounded-2xl flex items-center justify-center border border-red-500/20 shadow-lg shadow-red-500/10">
                  <XCircle size={36} className="animate-pulse" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-white">Activation Failed</h2>
                <p className="text-red-400/90 text-sm font-medium px-6">
                  {message}
                </p>
                <p className="text-gray-500 text-xs px-6 pt-1">
                  If you think this is a mistake, please contact your company administrator to receive a new invite link.
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={() => navigate('/login')}
                  className="btn bg-gray-800 text-gray-200 hover:bg-gray-700 w-full justify-center py-2.5 px-4 rounded-xl flex items-center gap-2 transition-all"
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
