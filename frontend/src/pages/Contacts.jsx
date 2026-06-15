import { useState, useEffect } from 'react';
import {
  Phone,
  Search,
  Plus,
  Upload,
  RefreshCw,
  Loader2,
  Trash2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';import CallScreen from '../components/CallScreen';
import callService from '../services/callService';

  
import { contactAPI } from '../services/api';
import Header from '../components/Header';
import Modal from '../components/Modal';
import * as XLSX from 'xlsx';

export default function Contacts() {
  const [activeCall, setActiveCall] = useState(null);
  const initiateCall = (number, name) => {
    const session = callService.makeCall(number);
    // Show CallScreen even if SIP session could not be created (dummy mode)
    setActiveCall({ number, name, call: session });
    if (!session) {
      console.warn('[Contacts] SIP session not created; showing CallScreen in dummy mode');
    }
  };
  const [contacts, setContacts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [form, setForm] = useState({ name: '', number: '', clientId: '', state: '', city: '' });
  const limit = 50;

  // Call handling state


  const load = async () => {
    setLoading(true);
    try {
      const res = await contactAPI.getAll({ search, page, limit });
      setContacts(res.data.contacts);
      setTotal(res.data.total);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page, search]);

  const handleAdd = async () => {
    if (!form.number) return alert('Number required');
    // Ensure clientId defaults to '0' and store as uppercase
    const payload = { ...form, clientId: (form.clientId || '0').toUpperCase() };
    try {
      await contactAPI.create(payload);
      setShowAdd(false);
      setForm({ name: '', number: '', clientId: '', state: '', city: '' });
      load();
    } catch (e) { alert(e.response?.data?.error || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this contact?')) return;
    await contactAPI.delete(id);
    load();
  };

  return (
    <div className="flex-1 overflow-auto">
      <Header title="Contacts" subtitle="Phonebook management" />
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 max-w-xs">
            <input className="input pl-8 text-sm" placeholder="Search name, number, client ID..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary"><Plus size={13} /> Add Contact</button>
          <button onClick={() => setShowImport(true)} className="btn-secondary"><Upload size={13} /> Import</button>
          <button onClick={load} className="btn-secondary"><RefreshCw size={13} /></button>
          <span className="ml-auto text-xs text-gray-500">{total} contacts</span>
        </div>

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-12">SR.</th>
                  <th>Client ID</th>
                  <th>Name</th>
                  <th>Number</th>
                  <th>Call</th>
                  <th>Status</th>
                  <th>City</th>
                  <th>Added</th>
                  <th className="w-16"></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-8"><Loader2 size={16} className="animate-spin inline mr-2 text-gray-500" /></td></tr>
                ) : contacts.map((c, i) => (
                  <tr key={c.id}>
                    <td className="text-gray-500 text-xs">{(page - 1) * limit + i + 1}</td>
                    <td className="font-mono text-xs text-gray-400">{c.client_id ? c.client_id.toUpperCase() : '0'}</td>
                    <td className="font-medium text-gray-200">{c.name || '—'}</td>
                    <td className="font-mono text-sm text-primary-400">{c.number}</td>
                    <td className="text-xs text-gray-400">
                      <button onClick={() => initiateCall(c.number, c.name)} className="ml-2 text-green-400 hover:text-green-300">
                        <Phone size={14} />
                      </button>
                    </td>
                    <td className="text-xs text-gray-400">{activeCall?.number === c.number ? 'online' : (c.status || 'online')}</td>
                    <td className="text-xs text-gray-400">{c.city || ''}</td>
                    <td className="text-xs text-gray-500">{new Date(c.created_at).toLocaleDateString('en-IN')}</td>
                    <td>
                      <button onClick={() => handleDelete(c.id)} className="text-gray-600 hover:text-red-400 p-1 rounded transition-colors">
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {Math.ceil(total / limit) > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
              <span className="text-xs text-gray-500">Page {page} of {Math.ceil(total / limit)}</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary py-1 px-2 text-xs"><ChevronLeft size={13} /></button>
                <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / limit)} className="btn-secondary py-1 px-2 text-xs"><ChevronRight size={13} /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add Contact">
        <div className="space-y-3">
          {[['Number *', 'number', 'text', '9XXXXXXXXX'], ['Name', 'name', 'text', 'Full Name'], ['Client ID', 'clientId', 'text', 'CL-001'], ['State', 'state', 'text', 'Delhi'], ['City', 'city', 'text', 'New Delhi']].map(([label, key, type, ph]) => (
            <div key={key}>
              <label className="text-xs text-gray-400 block mb-1">{label}</label>
              <input type={type} className="input" placeholder={ph} value={form[key] || ''} onChange={e => setForm({ ...form, [key]: e.target.value })} />
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowAdd(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button onClick={handleAdd} className="btn-primary flex-1 justify-center"><Plus size={13} /> Add</button>
          </div>
        </div>
      </Modal>

      <ImportModal isOpen={showImport} onClose={() => setShowImport(false)} onSuccess={load} />
      {activeCall && <CallScreen call={activeCall} onClose={() => setActiveCall(null)} />}
    </div>
  );
}

function ImportModal({ isOpen, onClose, onSuccess }) {
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [mapping, setMapping] = useState({ number: '', name: '', clientId: '', state: '', city: '' });
  const [loading, setLoading] = useState(false);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
      if (rows[0]) setHeaders(rows[0].map(String));
    };
    reader.readAsArrayBuffer(f);
  };

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('columnMapping', JSON.stringify(mapping));
      formData.append('addToPhonebook', 'true');
      await contactAPI.import(formData);
      onSuccess(); onClose();
    } catch (e) { alert(e.response?.data?.error || 'Import failed'); }
    finally { setLoading(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Import Contacts from Excel/CSV" size="lg">
      <div className="space-y-4">
        <label className="btn-secondary cursor-pointer w-full justify-center"><Upload size={13} /> Select Excel / CSV File<input type="file" className="hidden" accept=".xlsx,.xls,.csv" onChange={handleFile} /></label>
        {file && <p className="text-xs text-gray-400">📄 {file.name}</p>}
        {headers.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {[{ key: 'number', label: 'Number *' }, { key: 'name', label: 'Name' }, { key: 'clientId', label: 'Client ID' }, { key: 'state', label: 'State' }, { key: 'city', label: 'City' }].map(f => (
              <div key={f.key}>
                <label className="text-xs text-gray-400 block mb-1">{f.label}</label>
                <select className="select text-xs" value={mapping[f.key]} onChange={e => setMapping({ ...mapping, [f.key]: e.target.value })}>
                  <option value="">— Skip —</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
        <button onClick={handleImport} disabled={!file || loading} className="btn-primary w-full justify-center">
          {loading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} Import
        </button>
      </div>
    </Modal>
  );
}
