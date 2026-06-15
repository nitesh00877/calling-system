import { useState, useEffect } from 'react';
import { 
  Users, Trash2, Shield, Loader2, CheckCircle2, XCircle, Clock, Eye, EyeOff 
} from 'lucide-react';
import { authAPI } from '../services/api';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState({});

  useEffect(() => {
    fetchUsers();
  }, []);

  const togglePasswordVisibility = (userId) => {
    setVisiblePasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await authAPI.getUsers();
      setUsers(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load users list.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to delete user "${userName}"?`)) return;

    setError('');
    setSuccess('');
    try {
      await authAPI.deleteUser(userId);
      setSuccess(`User "${userName}" has been deleted successfully.`);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete user.');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
            <Users className="text-primary-500" />
            User Directory
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Monitor registered agents and supervisors and manage system access.
          </p>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl flex items-start gap-3 transition-all">
          <XCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 text-sm px-4 py-3 rounded-xl flex items-start gap-3 transition-all animate-in fade-in duration-300">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* User Table Card */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="animate-spin text-primary-500" size={32} />
            <p className="text-gray-500 text-sm">Loading users directory...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="mx-auto text-gray-700 mb-3" size={48} />
            <h3 className="text-white font-medium">No users found</h3>
            <p className="text-gray-500 text-sm mt-1">Ask your agents and supervisors to sign up using the registration link.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-900/30">
                  <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">User Info</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Extension</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Password</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Verification</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Last Login</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {users.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-900/10 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-500/10 text-primary-400 rounded-xl flex items-center justify-center font-bold text-sm">
                          {item.name[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-white text-sm">{item.name}</div>
                          <div className="text-gray-500 text-xs mt-0.5">{item.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                        item.role === 'admin' 
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                          : item.role === 'supervisor' 
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}>
                        <Shield size={12} />
                        {item.role.charAt(0).toUpperCase() + item.role.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-sm text-gray-300">
                      {item.extension || '—'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 font-mono text-sm text-gray-300">
                        <span>
                          {item.plain_password 
                            ? (visiblePasswords[item.id] ? item.plain_password : '••••••••')
                            : '—'
                          }
                        </span>
                        {item.plain_password && (
                          <button
                            onClick={() => togglePasswordVisibility(item.id)}
                            className="text-gray-500 hover:text-gray-300 p-1 rounded transition-colors"
                            title={visiblePasswords[item.id] ? "Hide Password" : "Show Password"}
                          >
                            {visiblePasswords[item.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {item.is_verified ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-400 bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20 font-medium">
                          <CheckCircle2 size={12} /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded-full border border-yellow-500/20 font-medium">
                          <Clock size={12} /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium`}>
                        <span className={`w-2 h-2 rounded-full ${item.is_active ? 'bg-green-500' : 'bg-gray-600'}`} />
                        <span className={item.is_active ? 'text-green-400' : 'text-gray-500'}>
                          {item.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500 font-mono">
                      {item.last_login 
                        ? new Date(item.last_login).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' }) 
                        : 'Never'
                      }
                    </td>
                    <td className="px-6 py-4 text-right">
                      {item.role !== 'admin' && (
                        <button
                          onClick={() => handleDelete(item.id, item.name)}
                          className="text-gray-500 hover:text-red-400 hover:bg-red-400/10 p-2 rounded-lg transition-all"
                          title="Delete User"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
