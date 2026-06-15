import { useState, useEffect, useCallback } from 'react';
import { Play, Square, Upload, RotateCcw, FileAudio, BarChart2, Trash2, Plus, Loader2, ChevronDown, RefreshCw } from 'lucide-react';
import { campaignAPI, contactAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import Header from '../components/Header';
import Modal from '../components/Modal';
import * as XLSX from 'xlsx';

const STATUS_COLORS = {
  answered: 'text-emerald-400', no_answer: 'text-gray-400', busy: 'text-yellow-400',
  failed: 'text-red-400', dialing: 'text-blue-400 animate-blink', pending: 'text-gray-600',
};
const STATUS_LABELS = {
  answered: 'Answered', no_answer: 'No Answer', busy: 'Busy', failed: 'Failed',
  dialing: 'Dialing...', pending: '----',
};

export default function VoiceBroadcasting() {
  const [campaigns, setCampaigns] = useState([]);
  const [selected, setSelected] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useState(null);
  const [form, setForm] = useState({ name: '', delaySeconds: 1, slotCount: 1, stopTime: '' });
  const { on, off } = useSocket();

  const loadCampaigns = useCallback(async () => {
    try {
      const res = await campaignAPI.getAll({ type: 'broadcast' });
      setCampaigns(res.data.campaigns);
      if (!selected && res.data.campaigns[0]) setSelected(res.data.campaigns[0]);
    } catch (e) { console.error(e); }
  }, [selected]);

  const loadContacts = useCallback(async (campaignId) => {
    if (!campaignId) return;
    setContactsLoading(true);
    try {
      const res = await campaignAPI.getContacts(campaignId, { limit: 200 });
      setContacts(res.data.contacts);
    } catch (e) { console.error(e); }
    finally { setContactsLoading(false); }
  }, []);

  useEffect(() => { loadCampaigns(); }, []);
  useEffect(() => { if (selected) loadContacts(selected.id); }, [selected]);

  // Real-time updates
  useEffect(() => {
    const onUpdate = (data) => {
      if (data.campaignId !== selected?.id) return;
      setContacts(prev => prev.map(c => c.id === data.contactId ? { ...c, status: data.status, call_duration: data.duration } : c));
      setCampaigns(prev => prev.map(c => c.id === data.campaignId ? { ...c, dialed_count: (c.dialed_count || 0) + 1 } : c));
    };
    const onStopped = (d) => { setCampaigns(prev => prev.map(c => c.id === d.campaignId ? { ...c, status: 'stopped' } : c)); };
    const onCompleted = (d) => { setCampaigns(prev => prev.map(c => c.id === d.campaignId ? { ...c, status: 'completed' } : c)); };
    on('campaign:contact_update', onUpdate);
    on('campaign:stopped', onStopped);
    on('campaign:completed', onCompleted);
    return () => { off('campaign:contact_update', onUpdate); off('campaign:stopped', onStopped); off('campaign:completed', onCompleted); };
  }, [selected, on, off]);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const res = await campaignAPI.create({ ...form, type: 'broadcast' });
      await loadCampaigns();
      setSelected(res.data);
      setShowNew(false);
      setForm({ name: '', delaySeconds: 1, slotCount: 1, stopTime: '' });
    } catch (e) { alert(e.response?.data?.error || 'Error'); }
    finally { setLoading(false); }
  };

  const handleStart = async () => {
    if (!selected) return;
    try {
      await campaignAPI.start(selected.id);
      setCampaigns(prev => prev.map(c => c.id === selected.id ? { ...c, status: 'running' } : c));
      setSelected(prev => ({ ...prev, status: 'running' }));
    } catch (e) { alert(e.response?.data?.error || 'Error starting campaign'); }
  };

  const handleStop = async () => {
    if (!selected) return;
    try {
      await campaignAPI.stop(selected.id);
      setCampaigns(prev => prev.map(c => c.id === selected.id ? { ...c, status: 'stopped' } : c));
      setSelected(prev => ({ ...prev, status: 'stopped' }));
    } catch (e) { alert(e.response?.data?.error || 'Error'); }
  };

  const handleReset = async () => {
    if (!selected || !confirm('Reset all dialing? Pending contacts will be re-queued.')) return;
    await campaignAPI.reset(selected.id);
    loadContacts(selected.id);
  };

  const handleReport = async () => {
    const res = await campaignAPI.getReport(selected.id);
    setReport(res.data);
    setShowReport(true);
  };

  const currentCampaign = campaigns.find(c => c.id === selected?.id) || selected;
  const isRunning = currentCampaign?.status === 'running';

  return (
    <div className="flex-1 overflow-auto">
      <Header title="Voice Broadcasting" subtitle="Bulk automated voice call campaigns" />
      <div className="p-4 space-y-4">
        {/* Campaign selector + toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <select className="select w-56 appearance-none pr-8 text-sm" value={selected?.id || ''} onChange={e => { const c = campaigns.find(x => x.id === e.target.value); setSelected(c); }}>
              <option value="">— Select Campaign —</option>
              {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
          <button onClick={() => setShowNew(true)} className="btn-secondary"><Plus size={13} /> New Campaign</button>
          <div className="h-6 w-px bg-gray-700" />
          <button onClick={handleStart} disabled={!selected || isRunning} className="btn-success"><Play size={13} /> Start</button>
          <button onClick={handleStop} disabled={!selected || !isRunning} className="btn-danger"><Square size={13} /> Stop</button>
          <button onClick={() => setShowUpload(true)} disabled={!selected} className="btn-secondary"><Upload size={13} /> Upload Contacts</button>
          <button onClick={handleReset} disabled={!selected} className="btn-secondary"><RotateCcw size={13} /> Reset Dialing</button>
          <button onClick={handleReport} disabled={!selected} className="btn-secondary"><BarChart2 size={13} /> Report</button>
          <button onClick={() => loadContacts(selected?.id)} disabled={!selected} className="btn-secondary"><RefreshCw size={13} /></button>

          {/* Campaign stats */}
          {currentCampaign && (
            <div className="flex items-center gap-3 ml-auto text-xs text-gray-500">
              <span className={`status-badge ${isRunning ? 'status-running' : 'status-stopped'}`}>{isRunning ? '● Running' : currentCampaign.status}</span>
              <span>Dialed: <b className="text-gray-300">{currentCampaign.dialed_count || 0}</b></span>
              <span>Answered: <b className="text-emerald-400">{currentCampaign.answered_count || 0}</b></span>
              <span>No Answer: <b className="text-gray-400">{currentCampaign.no_answer_count || 0}</b></span>
            </div>
          )}
        </div>

        {/* Contacts table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">SR.</th>
                  <th>Name</th>
                  <th>Client ID</th>
                  <th>Number</th>
                  <th>Date/Time</th>
                  <th>Other6</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {contactsLoading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-500"><Loader2 size={16} className="animate-spin inline mr-2" />Loading...</td></tr>
                ) : contacts.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-500">
                    <Upload size={24} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No contacts. Upload contacts to start.</p>
                  </td></tr>
                ) : contacts.map((c, i) => (
                  <tr key={c.id} className={c.status === 'answered' ? 'row-answered' : c.status === 'dialing' ? 'row-outbound' : ''}>
                    <td className="text-gray-500 text-xs">{i + 1}</td>
                    <td className="font-medium text-gray-200">{c.name || '—'}</td>
                    <td className="font-mono text-xs text-gray-400">{c.client_id || ''}</td>
                    <td className="font-mono text-sm text-primary-400">{c.number}</td>
                    <td className="text-xs text-gray-500">{c.dialed_at ? new Date(c.dialed_at).toLocaleString('en-IN', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : ''}</td>
                    <td className="text-xs text-gray-500">{c.other6 || ''}</td>
                    <td>
                      <span className={`text-xs font-medium ${STATUS_COLORS[c.status] || 'text-gray-500'}`}>
                        {STATUS_LABELS[c.status] || c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* New Campaign Modal */}
      <Modal isOpen={showNew} onClose={() => setShowNew(false)} title="New Voice Broadcasting Campaign">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-gray-400 font-medium block mb-1">Campaign Name</label>
            <input className="input" placeholder="e.g. June Hiring Drive" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 font-medium block mb-1">Delay (seconds)</label>
              <input type="number" className="input" min="0" value={form.delaySeconds} onChange={e => setForm({...form, delaySeconds: e.target.value})} />
            </div>
            <div>
              <label className="text-xs text-gray-400 font-medium block mb-1">Concurrent Slots</label>
              <input type="number" className="input" min="1" max="10" value={form.slotCount} onChange={e => setForm({...form, slotCount: e.target.value})} />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-400 font-medium block mb-1">Stop Time (optional)</label>
            <input type="time" className="input" value={form.stopTime} onChange={e => setForm({...form, stopTime: e.target.value})} />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowNew(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button onClick={handleCreate} disabled={!form.name || loading} className="btn-primary flex-1 justify-center">
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Create
            </button>
          </div>
        </div>
      </Modal>

      {/* Upload Contacts Modal */}
      <UploadContactsModal isOpen={showUpload} onClose={() => setShowUpload(false)} campaignId={selected?.id} onSuccess={() => loadContacts(selected?.id)} />

      {/* Report Modal */}
      <Modal isOpen={showReport} onClose={() => setShowReport(false)} title="Campaign Report" size="lg">
        {report && <CampaignReport report={report} />}
      </Modal>
    </div>
  );
}

// ── Upload Contacts Sub-component ──────────────────────────
function UploadContactsModal({ isOpen, onClose, campaignId, onSuccess }) {
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [mapping, setMapping] = useState({ name: '', number: '', clientId: '', state: '', city: '', other6: '' });
  const [addToPhonebook, setAddToPhonebook] = useState(true);
  const [loading, setLoading] = useState(false);
  const [startRow, setStartRow] = useState(1);
  const [endRow, setEndRow] = useState(0);
  const [parsedData, setParsedData] = useState([]);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
      if (rows[0]) {
        setHeaders(rows[0].map(String));
        setEndRow(rows.length - 1);
        setParsedData(rows);
      }
    };
    reader.readAsArrayBuffer(f);
  };

  const handleUpload = async () => {
    if (!file || !campaignId) return;
    setLoading(true);
    try {
      // Build contacts from parsed data
      const dataRows = parsedData.slice(startRow, endRow > 0 ? endRow + 1 : undefined);
      const contacts = dataRows.map(row => {
        const get = (field) => { const col = mapping[field]; if (!col) return ''; const idx = parsedData[0].indexOf(col); return idx >= 0 ? String(row[idx] || '') : ''; };
        return { name: get('name'), number: get('number'), clientId: get('clientId'), state: get('state'), city: get('city'), other6: get('other6') };
      }).filter(c => c.number);

      await campaignAPI.addContacts(campaignId, { contacts, addToPhonebook });
      onSuccess();
      onClose();
    } catch (e) { alert(e.response?.data?.error || 'Upload failed'); }
    finally { setLoading(false); }
  };

  const fields = [
    { key: 'clientId', label: 'Client ID' }, { key: 'name', label: 'Name' }, { key: 'number', label: 'Number' },
    { key: 'state', label: 'State' }, { key: 'city', label: 'City' }, { key: 'other6', label: 'Other6' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Calls — Upload Contacts" size="lg">
      <div className="space-y-5">
        <div className="flex gap-3">
          <button onClick={() => campaignAPI.deleteContacts(campaignId, 'dialled').then(onSuccess)} className="btn-danger text-xs">Deleted Dialled</button>
          <button onClick={() => campaignAPI.deleteContacts(campaignId, 'all').then(onSuccess)} className="btn-danger text-xs">Delete All</button>
        </div>

        <div className="flex items-center gap-3">
          <label className="btn-secondary cursor-pointer">
            <Upload size={13} /> Select File
            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileChange} />
          </label>
          <span className="text-sm text-gray-400">{file ? file.name : 'No File Selected'}</span>
        </div>

        {file && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-gray-400 block mb-1">Start Row</label>
                <input type="number" className="input" value={startRow} onChange={e => setStartRow(parseInt(e.target.value))} />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">End Row</label>
                <input type="number" className="input" value={endRow} onChange={e => setEndRow(parseInt(e.target.value))} />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">Sheet No.</label>
                <input type="number" className="input" value={1} readOnly />
              </div>
            </div>

            <div>
              <p className="text-xs text-gray-400 font-medium mb-3">Map Columns (Specify Columns)</p>
              <div className="grid grid-cols-3 gap-2">
                {fields.map(f => (
                  <div key={f.key}>
                    <label className="text-xs text-gray-500 block mb-1">{f.label}</label>
                    <select className="select text-xs" value={mapping[f.key]} onChange={e => setMapping({...mapping, [f.key]: e.target.value})}>
                      <option value="">— Skip —</option>
                      {headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => setAddToPhonebook(!addToPhonebook)} className={`w-10 h-5 rounded-full transition-colors relative ${addToPhonebook ? 'bg-primary-500' : 'bg-gray-700'}`}>
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${addToPhonebook ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
              <span className="text-xs text-gray-400">Also add to phonebook</span>
            </div>
          </>
        )}

        <button onClick={handleUpload} disabled={!file || loading} className="btn-primary w-full justify-center">
          {loading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} Upload Numbers
        </button>
      </div>
    </Modal>
  );
}

function CampaignReport({ report }) {
  const c = report.campaign;
  const statMap = Object.fromEntries((report.stats || []).map(s => [s.status, parseInt(s.count)]));
  const total = c.total_contacts || 1;
  const items = [
    { label: 'Answered', value: statMap.answered || 0, color: 'bg-emerald-500' },
    { label: 'No Answer', value: statMap.no_answer || 0, color: 'bg-gray-500' },
    { label: 'Busy', value: statMap.busy || 0, color: 'bg-yellow-500' },
    { label: 'Failed', value: statMap.failed || 0, color: 'bg-red-500' },
    { label: 'Pending', value: statMap.pending || 0, color: 'bg-blue-500' },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="bg-gray-800 rounded-lg p-3"><p className="text-2xl font-bold text-white">{c.total_contacts}</p><p className="text-xs text-gray-500">Total</p></div>
        <div className="bg-gray-800 rounded-lg p-3"><p className="text-2xl font-bold text-emerald-400">{c.answered_count}</p><p className="text-xs text-gray-500">Answered</p></div>
        <div className="bg-gray-800 rounded-lg p-3"><p className="text-2xl font-bold text-gray-400">{c.no_answer_count}</p><p className="text-xs text-gray-500">No Answer</p></div>
      </div>
      {items.map(it => (
        <div key={it.label} className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-20">{it.label}</span>
          <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
            <div className={`h-full ${it.color} rounded-full`} style={{ width: `${(it.value / total) * 100}%` }} />
          </div>
          <span className="text-xs font-mono text-gray-300 w-10 text-right">{it.value}</span>
        </div>
      ))}
    </div>
  );
}
