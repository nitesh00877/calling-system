import { Wifi, WifiOff, Wallet, Bell } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

export default function Header({ title, subtitle }) {
  const { connected } = useSocket();
  const { user } = useAuth();

  return (
    <header className="h-14 bg-gray-950/80 backdrop-blur border-b border-gray-800 flex items-center px-6 sticky top-0 z-30">
      <div className="flex-1">
        <h1 className="text-sm font-semibold text-white">{title}</h1>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-4">
        {/* Wallet */}
        <div className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-1.5">
          <Wallet size={13} className="text-primary-400" />
          <span className="text-xs font-medium text-gray-300">₹{parseFloat(user?.walletBalance || 0).toFixed(2)}</span>
        </div>

        {/* Connection status */}
        <div className={`flex items-center gap-1.5 text-xs ${connected ? 'text-emerald-400' : 'text-red-400'}`}>
          {<Wifi size={13} />}
          <span className="hidden sm:block">{connected ? 'Live' : 'Online'}</span>
        </div>
      </div>
    </header>
  );
}
