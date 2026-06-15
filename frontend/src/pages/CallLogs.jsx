import { useState, useEffect, useCallback } from 'react';
import JsSIP from "jssip"; // ✅ ADD
import { PhoneIncoming, PhoneOutgoing, PhoneMissed, Phone, Search, Filter, RefreshCw, Play, Flag, StickyNote, ChevronLeft, ChevronRight } from 'lucide-react';
import { callLogAPI } from '../services/api';
import Header from '../components/Header';
import Modal from '../components/Modal';
import CallScreen from '../components/CallScreen';
import callService from '../services/callService';
import { Download } from 'lucide-react';
import * as XLSX from 'xlsx';

const MODE_ICON = {
  inbound: <PhoneIncoming size={14} className="text-emerald-400" />,
  outbound: <PhoneOutgoing size={14} className="text-blue-400" />,
  missed: <PhoneMissed size={14} className="text-red-400" />,
};
const MODE_ROW = { inbound: 'row-answered', outbound: 'row-outbound', missed: 'row-missed' };

function fmtDuration(sec) {
  if (!sec) return '00:00:00';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
}

export default function CallLogs() {
  const [activeCall, setActiveCall] = useState(null); // holds call info for CallScreen
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [todayMode, setTodayMode] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ mode: '', startDate: '', endDate: '', number: '' });
  const [selectedLog, setSelectedLog] = useState(null);
  const limit = 50;

  // 🔥 LOAD API DATA
  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (todayMode) {
        const res = await callLogAPI.getToday();
        setLogs(res.data.logs);
        setTotal(res.data.logs.length);
      } else {
        const res = await callLogAPI.getAll({ ...filters, page, limit });
        setLogs(res.data.logs);
        setTotal(res.data.total);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [todayMode, filters, page]);

  // 🔥 EXISTING USE EFFECT (UNCHANGED)
  useEffect(() => { load(); }, [load]);

  // 🔥 NEW SIP / WEBRTC LISTENER (ADDED - NOTHING REMOVED)
  useEffect(() => {

    // ✅ FIX: fallback URL (empty string issue solved)
    const WS_URL = import.meta.env.VITE_SIP_WS_URL?.trim() || "ws://13.126.118.174:5066";

    console.log("🌐 SIP WS URL:", WS_URL);

    const socket = new JsSIP.WebSocketInterface(WS_URL);

    const configuration = {
      sockets: [socket],
      uri: "sip:1000@13.126.118.174",
      password: "1234",
      session_timers: false,
      register: true // ✅ IMPORTANT
    };

    const ua = new JsSIP.UA(configuration);

    // ✅ DEBUG EVENTS
    ua.on('connected', () => {
      console.log("✅ WebSocket connected");
    });

    ua.on('disconnected', () => {
      console.log("❌ WebSocket disconnected");
    });

    ua.on('registered', () => {
      console.log("✅ SIP Registered successfully");
    });

    ua.on('registrationFailed', (e) => {
      console.log("❌ Registration Failed:", e);
    });

    ua.on('newRTCSession', function (data) {
      const session = data.session;

      if (session.direction === "incoming") {
        console.log("📞 Incoming call from:", session.remote_identity.uri.user);

        // auto answer (optional)
        session.answer({
          mediaConstraints: { audio: true, video: false }
        });
      }

      session.on('accepted', () => {
        console.log("✅ Call connected");
      });

      session.on('ended', () => {
        console.log("❌ Call ended");
      });

      session.on('failed', (e) => {
        console.log("⚠️ Call failed", e);
      });
    });

    // ✅ START UA
    ua.start();

    console.log("🚀 SIP UA Started");

  }, []);
  // Export logs to Excel
  const exportLogs = () => {
    const ws = XLSX.utils.json_to_sheet(logs.map(log => ({
      ID: log.id,
      Mode: log.mode,
      Date: new Date(log.created_at).toLocaleString('en-IN'),
      'Caller Name': log.caller_name,
      'Caller Number': log.caller_number,
      'Called Number': log.called_number,
      Duration: fmtDuration(log.duration),
      Disposition: log.disposition,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CallLogs');
    XLSX.writeFile(wb, 'call_logs.xlsx');
  };

  // Initiate a SIP call using callService
  const initiateCall = (number, name) => {
    const session = callService.makeCall(number);
    if (session) {
      setActiveCall({ number, name, call: session });
    } else {
      console.error('Failed to create SIP session');
    }
  };


  const totalPages = Math.ceil(total / limit);

  return (
    <div className="flex-1 overflow-auto">
      <Header title="Call Logs" subtitle="Complete call history & CDR" />
      <div className="p-4 space-y-3">

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => { setTodayMode(true); setPage(1); }} className={todayMode ? 'btn-primary' : 'btn-secondary'}>
            Today Calls
          </button>
          <button onClick={() => { setTodayMode(false); setPage(1); }} className={!todayMode ? 'btn-primary' : 'btn-secondary'}>
            <Filter size={13} /> All Logs
          </button>
          {!todayMode && (
            <>
              <select className="select w-32 text-xs" value={filters.mode} onChange={e => setFilters({ ...filters, mode: e.target.value })}>
                <option value="">All Modes</option>
                <option value="inbound">Inbound</option>
                <option value="outbound">Outbound</option>
                <option value="missed">Missed</option>
              </select>
              <input type="date" className="input w-36 text-xs" value={filters.startDate} onChange={e => setFilters({ ...filters, startDate: e.target.value })} />
              <input type="date" className="input w-36 text-xs" value={filters.endDate} onChange={e => setFilters({ ...filters, endDate: e.target.value })} />
              <div className="relative">
                <input className="input w-40 text-xs pl-7" placeholder="Search number..." value={filters.number} onChange={e => setFilters({ ...filters, number: e.target.value })} />
                <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500" />
              </div>
            </>
          )}
          <button onClick={load} className="btn-secondary"><RefreshCw size={13} /></button>
          <button onClick={exportLogs} className="btn-secondary ml-2"><Download size={13} /> Export</button>
          <span className="ml-auto text-xs text-gray-500">{total} records</span>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">SR.</th>
                  <th className="w-12">Mode</th>
                  <th>Date</th>
                  <th>Client ID</th>
                  <th>Disposition</th>
                  <th>Terminal No.</th>
                  <th>Caller Name</th>
                  <th>Caller No.</th>
                  <th>Duration</th>
                  <th className="w-16 text-center">Flag</th>
                  <th className="w-16 text-center">Note</th>
                  <th className="w-16 text-center">Listen</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={12} className="text-center py-8 text-gray-500">
                    <RefreshCw size={16} className="animate-spin inline mr-2" />Loading...
                  </td></tr>
                ) : logs.length === 0 ? (
                  <tr><td colSpan={12} className="text-center py-12 text-gray-500">
                    <PhoneOutgoing size={24} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No call logs found.</p>
                  </td></tr>
                ) : logs.map((log, i) => (
                  <tr key={log.id} className={`${MODE_ROW[log.mode] || ''} cursor-pointer`} onClick={() => setSelectedLog(log)}>
                    <td className="text-gray-500 text-xs">{(page - 1) * limit + i + 1}</td>
                    <td className="text-center">{MODE_ICON[log.mode] || MODE_ICON.outbound}</td>
                    <td className="text-xs text-gray-400 font-mono">
                      {new Date(log.created_at).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="text-xs text-gray-400">{log.client_id || '0'}</td>
                    <td className="text-xs text-gray-400">{log.disposition || ''}</td>
                    <td className="text-xs text-gray-400 text-center">{log.terminal_no ?? 0}</td>
                    <td className="font-medium text-gray-200 text-sm">{log.caller_name || ''}</td>
                    <td className="font-mono text-sm text-primary-400">
                      {log.caller_number || log.called_number || ''}
                      <button onClick={(e) => { e.stopPropagation(); initiateCall(log.caller_number || log.called_number || '', log.caller_name); }} className="ml-2 text-green-400 hover:text-green-300"><Phone size={14} /></button>
                    </td>
                    <td className="font-mono text-xs text-gray-300">{fmtDuration(log.duration)}</td>
                    <td className="text-center">
                      <span className={`text-xs font-mono ${log.flag > 0 ? 'text-yellow-400' : 'text-gray-600'}`}>{log.flag ?? 0}</span>
                    </td>
                    <td className="text-center">
                      {log.notes ? <StickyNote size={12} className="mx-auto text-blue-400" /> : <span className="text-xs text-gray-600">0</span>}
                    </td>
                    <td className="text-center">
                      {log.recording_path ? (
                        <button onClick={e => { e.stopPropagation(); }} className="text-primary-400 hover:text-primary-300">
                          <Play size={12} />
                        </button>
                      ) : <span className="text-xs text-gray-600">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!todayMode && totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
              <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary py-1 px-2 text-xs"><ChevronLeft size={13} /></button>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary py-1 px-2 text-xs"><ChevronRight size={13} /></button>
              </div>
            </div>
          )}
        </div>

        <div className="text-xs text-gray-600 font-mono px-1">
          Port: COM3 | S/W Ver: 1.0 | TeleCRM Production
        </div>
      </div>

      {selectedLog && (
        <Modal isOpen={!!selectedLog} onClose={() => setSelectedLog(null)} title="Call Log Detail">
          <div className="space-y-3 text-sm">
            {[
              ['Mode', selectedLog.mode], ['Date/Time', new Date(selectedLog.created_at).toLocaleString('en-IN')],
              ['Caller Name', selectedLog.caller_name], ['Caller Number', selectedLog.caller_number],
              ['Called Number', selectedLog.called_number], ['Duration', fmtDuration(selectedLog.duration)],
              ['Disposition', selectedLog.disposition], ['Hangup Cause', selectedLog.hangup_cause],
              ['SIP Call ID', selectedLog.sip_call_id], ['Terminal No', selectedLog.terminal_no],
              ['Notes', selectedLog.notes],
            ].map(([label, value]) => value ? (
              <div key={label} className="flex gap-3">
                <span className="text-gray-500 w-32 flex-shrink-0">{label}</span>
                <span className="text-gray-200 font-mono text-xs">{String(value)}</span>
              </div>
            ) : null)}
          </div>
        </Modal>
      )}
      {/* CallScreen modal */}
      {activeCall && (
        <CallScreen call={activeCall} onClose={() => setActiveCall(null)} />
      )}
    </div>
  );
}
