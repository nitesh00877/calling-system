import { useState, useEffect } from 'react';
import { Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed, Clock, Users, Radio, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { dashboardAPI } from '../services/api';
import Header from '../components/Header';

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="card p-4 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-xl font-bold text-white mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function fmtDuration(sec) {
  if (!sec) return '0:00';
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState([]);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [sRes, aRes] = await Promise.all([dashboardAPI.getStats(), dashboardAPI.getAnalytics(days)]);
        setStats(sRes.data);
        setAnalytics(aRes.data.analytics);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [days]);

  const t = stats?.today || {};

  return (
    <div className="flex-1 overflow-auto">
      <Header title="Dashboard" subtitle="Real-time call analytics" />
      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Phone} label="Total Calls Today" value={t.total_calls || 0} color="bg-primary-500/10 text-primary-400" />
          <StatCard icon={PhoneIncoming} label="Inbound" value={t.inbound || 0} sub="Received" color="bg-emerald-500/10 text-emerald-400" />
          <StatCard icon={PhoneOutgoing} label="Outbound" value={t.outbound || 0} sub="Dialed" color="bg-blue-500/10 text-blue-400" />
          <StatCard icon={PhoneMissed} label="Missed" value={t.missed || 0} sub="Unanswered" color="bg-red-500/10 text-red-400" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <StatCard icon={Clock} label="Avg Call Duration" value={fmtDuration(Math.floor(t.avg_duration || 0))} sub="Min:Sec" color="bg-yellow-500/10 text-yellow-400" />
          <StatCard icon={Users} label="Total Contacts" value={stats?.totalContacts || 0} color="bg-purple-500/10 text-purple-400" />
          <StatCard icon={Radio} label="Running Campaigns" value={stats?.runningCampaigns || 0} sub="Active now" color="bg-emerald-500/10 text-emerald-400" />
        </div>

        {/* Analytics chart */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold text-white">Call Volume</h3>
            <select className="select w-auto text-xs" value={days} onChange={e => setDays(e.target.value)}>
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={analytics} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="inbound" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="outbound" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={v => v?.slice(5)} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="inbound" stroke="#22c55e" fill="url(#inbound)" strokeWidth={2} name="Inbound" />
              <Area type="monotone" dataKey="outbound" stroke="#f97316" fill="url(#outbound)" strokeWidth={2} name="Outbound" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top agents */}
        {stats?.topAgents?.length > 0 && (
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Top Agents Today</h3>
            <div className="space-y-3">
              {stats.topAgents.map((agent, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-primary-500/20 rounded-full flex items-center justify-center text-primary-400 text-xs font-bold">{i + 1}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-300">{agent.name || 'Unknown'}</span>
                      <span className="text-xs font-mono text-primary-400">{agent.call_count} calls</span>
                    </div>
                    <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${Math.min(100, (agent.call_count / (stats.topAgents[0]?.call_count || 1)) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
