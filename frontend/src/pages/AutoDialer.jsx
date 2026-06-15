import { useState, useEffect, useCallback } from 'react';
import { Play, Square, Users, Phone, RefreshCw, ChevronDown, Loader2, Plus, BarChart2 } from 'lucide-react';
import { campaignAPI, dialerAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import Header from '../components/Header';
import Modal from '../components/Modal';
import * as XLSX from 'xlsx';

const STATUS_DOT = {
  pending: 'bg-gray-600',
  dialing: 'bg-blue-400 animate-pulse',
  answered: 'bg-emerald-400',
  no_answer: 'bg-gray-500',
  busy: 'bg-yellow-400',
  failed: 'bg-red-500',
};

export default function AutoDialer() {
  const [campaigns, setCampaigns] = useState([]);
  const [selected, setSelected] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [dispositions, setDispositions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showManage, setShowManage] = useState(false);
  const [form, setForm] = useState({ name: '', delaySeconds: 2, slotCount: 1 });
  const { on, off } = useSocket();

  const loadCampaigns = useCallback(async () => {
    try {
      const res = await campaignAPI.getAll({ type: 'autodialer' });
      setCampaigns(res.data.campaigns);
      if (!selected && res.data.campaigns[0]) setSelected(res.data.campaigns[0]);
    } catch (e) { console.error(e); }
  }, []);

  const loadContacts = useCallback(async (id) => {
    if (!id) return;
    try {
      const res = await dialerAPI.getContacts(id);
      setContacts(res.data.contacts);
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    loadCampaigns();
    dialerAPI.getDispositions().then(r => setDispositions(r.data.dispositions)).catch(() => {});
  }, []);

  useEffect(() => { if (selected) loadContacts(selected.id); }, [selected]);

  // Real-time
  useEffect(() => {
    const onCalling = (d) => {
      if (d.campaignId !== selected?.id) return;
      setContacts(prev => prev.map(c => c.id === d.contact.id ? { ...c, status: 'dialing' } : c));
    };
    const onResult = (d) => {
      if (d.campaignId !== selected?.id) return;
      setContacts(prev => prev.map(c => c.id === d.contactId ? { ...c, status: d.outcome, call_duration: d.duration } : c));
    };
    on('dialer:calling', onCalling);
    on('dialer:call_result', onResult);
    return () => { off('dialer:calling', onCalling); off('dialer:call_result', onResult); };
  }, [selected, on, off]);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const res = await campaignAPI.create({ ...form, type: 'autodialer' });
      await loadCampaigns();
      setSelected(res.data);
      setShowNew(false);
      setForm({ name: '', delaySeconds: 2, slotCount: 1 });
    } catch (e) { alert(e.response?.data?.error || 'Error'); }
    finally { setLoading(false); }
  };

  const handleStart = async () => {
    if (!selected) return;
    try {
      await dialerAPI.start(selected.id);
      setCampaigns(prev => prev.map(c => c.id === selected.id ? { ...c, status: 'running' } : c));
      setSelected(prev => ({ ...prev, status: 'running' }));
    } catch (e) { alert(e.response?.data?.error || 'Error'); }
  };

  const handleStop = async () => {
    if (!selected) return;
    try {
      await dialerAPI.stop(selected.id);
      setCampaigns(prev => prev.map(c => c.id === selected.id ? { ...c, status: 'stopped' } : c));
      setSelected(prev => ({ ...prev, status: 'stopped' }));
    } catch (e) { alert(e.response?.data?.error || 'Error'); }
  };

  const handleDisposition = async (contactId, disposition) => {
    setContacts(prev => prev.map(c => c.id === contactId ? { ...c, disposition } : c));
    await dialerAPI.updateDisposition({ contactId, disposition }).catch(() => {});
  };

  const currentCampaign = campaigns.find(c => c.id === selected?.id) || selected;
  const isRunning = currentCampaign?.status === 'running';

  const pendingCount = contacts.filter(c => c.status === 'pending').length;
  const dialedCount = contacts.filter(c => c.status !== 'pending').length;

  return (
    <div className="flex-1 overflow-auto">
      <Header title="Auto Dialer" subtitle="Power dialer with agent-side disposition" />
      <div className="p-4 space-y-4">

        {/* Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <select className="select w-56 appearance-none pr-8 text-sm" value={selected?.id || ''} onChange={e => { const c = campaigns.find(x => x.id === e.target.value); setSelected(c); }}>
              <option value="">— Select Campaign —</option>
              {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
          <button onClick={() => setShowNew(true)} className="btn-secondary"><Plus size={13} /> New</button>
          <div className="h-6 w-px bg-gray-700" />
          <button onClick={handleStart} disabled={!selected || isRunning} className="btn-success"><Play size={13} /> Start Dialing</button>
          <button onClick={handleStop} disabled={!selected || !isRunning} className="btn-danger"><Square size={13} /> Stop Dialing</button>
          <button onClick={() => setShowManage(true)} disabled={!selected} className="btn-secondary"><Users size={13} /> Manage Dialer Contacts</button>
          <button onClick={() => dialerAPI.getToday(selected?.id).then(r => setContacts(r.data.contacts)).catch(() => {})} disabled={!selected} className="btn-secondary"><Phone size={13} /> Today Calls</button>
          <button onClick={() => loadContacts(selected?.id)} disabled={!selected} className="btn-secondary"><RefreshCw size={13} /> Reset Dialing</button>

          {currentCampaign && (
            <div className="flex items-center gap-3 ml-auto text-xs text-gray-500">
              <span className={`status-badge ${isRunning ? 'status-running' : 'status-stopped'}`}>{isRunning ? '● Running' : 'Stopped'}</span>
              <span>Pending: <b className="text-blue-400">{pendingCount}</b></span>
              <span>Dialed: <b className="text-gray-300">{dialedCount}</b></span>
            </div>
          )}
        </div>

        {/* Auto Dialer table */}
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
                  <th className="w-40">Disposition</th>
                  <th className="w-16 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {contacts.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-500">
                    <Users size={24} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No contacts loaded. Select or create a campaign.</p>
                  </td></tr>
                ) : contacts.map((c, i) => (
                  <tr key={c.id} className={c.status === 'dialing' ? 'row-outbound' : c.status === 'answered' ? 'row-answered' : ''}>
                    <td className="text-gray-500 text-xs">{i + 1}</td>
                    <td className="font-medium text-gray-200">{c.name || '—'}</td>
                    <td className="font-mono text-xs text-gray-400">{c.client_id || ''}</td>
                    <td className="font-mono text-sm text-primary-400">{c.number}</td>
                    <td className="text-xs text-gray-500">{c.dialed_at ? new Date(c.dialed_at).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</td>
                    <td>
                      <select
                        className="select text-xs py-1 px-2"
                        value={c.disposition || ''}
                        onChange={e => handleDisposition(c.id, e.target.value)}
                      >
                        <option value=""></option>
                        {dispositions.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                      </select>
                    </td>
                    <td className="text-center">
                      <div className="relative inline-block">
                        <div className={`w-5 h-5 rounded-full ${STATUS_DOT[c.status] || 'bg-gray-600'}`} title={c.status} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* New Campaign Modal */}
      <Modal isOpen={showNew} onClose={() => setShowNew(false)} title="New Auto-Dialer Campaign">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-gray-400 font-medium block mb-1">Campaign Name</label>
            <input className="input" placeholder="e.g. Sales Outreach Q2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 font-medium block mb-1">Delay (seconds)</label>
              <input type="number" className="input" min="1" value={form.delaySeconds} onChange={e => setForm({ ...form, delaySeconds: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-gray-400 font-medium block mb-1">Concurrent Lines</label>
              <input type="number" className="input" min="1" max="5" value={form.slotCount} onChange={e => setForm({ ...form, slotCount: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowNew(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button onClick={handleCreate} disabled={!form.name || loading} className="btn-primary flex-1 justify-center">
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Create
            </button>
          </div>
        </div>
      </Modal>

      {/* Manage Contacts Modal */}
      <ManageContactsModal isOpen={showManage} onClose={() => setShowManage(false)} campaignId={selected?.id} onSuccess={() => loadContacts(selected?.id)} />
    </div>
  );
}

function ManageContactsModal({ isOpen, onClose, campaignId, onSuccess }) {
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [mapping, setMapping] = useState({ name: '', number: '', clientId: '' });
  const [parsedData, setParsedData] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const wb = XLSX.read(ev.target.result, { type: 'binary' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
      if (rows[0]) { setHeaders(rows[0].map(String)); setParsedData(rows); }
    };
    reader.readAsBinaryString(f);
  };

  const handleUpload = async () => {
    if (!file || !campaignId) return;
    setLoading(true);
    try {
      const dataRows = parsedData.slice(1);
      const contacts = dataRows.map(row => {
        const get = (field) => { const col = mapping[field]; if (!col) return ''; const idx = parsedData[0].indexOf(col); return idx >= 0 ? String(row[idx] || '') : ''; };
        return { name: get('name'), number: get('number'), clientId: get('clientId') };
      }).filter(c => c.number);
      await campaignAPI.addContacts(campaignId, { contacts, addToPhonebook: true });
      onSuccess(); onClose();
    } catch (e) { alert(e.response?.data?.error || 'Error'); }
    finally { setLoading(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Manage Dialer Contacts" size="lg">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <label className="btn-secondary cursor-pointer"><Plus size={13} /> Select File<input type="file" className="hidden" accept=".xlsx,.xls,.csv" onChange={handleFile} /></label>
          <span className="text-sm text-gray-400">{file?.name || 'No file selected'}</span>
        </div>
        {file && (
          <>
            <div className="grid grid-cols-3 gap-3">
              {[{ key: 'clientId', label: 'Client ID' }, { key: 'name', label: 'Name' }, { key: 'number', label: 'Number *' }].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-gray-400 block mb-1">{f.label}</label>
                  <select className="select text-xs" value={mapping[f.key]} onChange={e => setMapping({ ...mapping, [f.key]: e.target.value })}>
                    <option value="">— Skip —</option>
                    {headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500">{parsedData.length - 1} rows detected</p>
          </>
        )}
        <button onClick={handleUpload} disabled={!file || loading} className="btn-primary w-full justify-center">
          {loading ? <Loader2 size={13} className="animate-spin" /> : <Users size={13} />} Import Contacts
        </button>
      </div>
    </Modal>
  );
}
