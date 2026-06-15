import { useState } from 'react';
import { Plus, Layers, Phone, Hash, ArrowRight, Trash2, Save } from 'lucide-react';
import Header from '../components/Header';

const NODE_TYPES = {
  greeting: { label: 'Greeting', color: 'border-blue-500 bg-blue-500/10', icon: '👋' },
  menu: { label: 'Menu (DTMF)', color: 'border-primary-500 bg-primary-500/10', icon: '🔢' },
  transfer: { label: 'Transfer', color: 'border-emerald-500 bg-emerald-500/10', icon: '↗️' },
  playback: { label: 'Play Audio', color: 'border-purple-500 bg-purple-500/10', icon: '🔊' },
  hangup: { label: 'Hang Up', color: 'border-red-500 bg-red-500/10', icon: '📵' },
};

const DEFAULT_FLOW = [
  { id: '1', type: 'greeting', text: 'Welcome to our company. Thank you for calling.', next: '2' },
  { id: '2', type: 'menu', text: 'Press 1 for Sales. Press 2 for HR. Press 3 for Support.', options: { '1': 'Sales', '2': 'HR', '3': 'Support' }, next: '3' },
  { id: '3', type: 'transfer', text: 'Transferring your call...', destination: '1001', next: null },
];

export default function IVR() {
  const [nodes, setNodes] = useState(DEFAULT_FLOW);
  const [selected, setSelected] = useState(null);
  const [ivrName, setIvrName] = useState('Main IVR');
  const [saved, setSaved] = useState(false);

  const addNode = (type) => {
    const id = String(Date.now());
    setNodes(prev => [...prev, { id, type, text: `New ${NODE_TYPES[type].label}`, next: null }]);
  };

  const updateNode = (id, updates) => {
    setNodes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const deleteNode = (id) => {
    setNodes(prev => prev.filter(n => n.id !== id));
    if (selected === id) setSelected(null);
  };

  const handleSave = () => {
    const flow = { name: ivrName, nodes };
    console.log('IVR Flow saved:', JSON.stringify(flow, null, 2));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    // TODO: POST to /api/ivr-flows
  };

  const sel = nodes.find(n => n.id === selected);

  return (
    <div className="flex-1 overflow-auto">
      <Header title="IVR Builder" subtitle="Design your call flow visually" />
      <div className="p-4 flex gap-4 h-[calc(100vh-120px)]">

        {/* Node palette */}
        <div className="w-48 flex-shrink-0 space-y-2">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-3">Add Node</p>
          {Object.entries(NODE_TYPES).map(([type, cfg]) => (
            <button key={type} onClick={() => addNode(type)}
              className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 transition-all hover:brightness-110 ${cfg.color}`}>
              <span>{cfg.icon}</span> {cfg.label}
            </button>
          ))}
          <div className="pt-4">
            <input className="input text-xs mb-2" placeholder="IVR Name" value={ivrName} onChange={e => setIvrName(e.target.value)} />
            <button onClick={handleSave} className={`btn-primary w-full justify-center text-xs ${saved ? 'bg-emerald-600' : ''}`}>
              <Save size={12} /> {saved ? 'Saved!' : 'Save Flow'}
            </button>
          </div>
        </div>

        {/* Flow canvas */}
        <div className="flex-1 card p-4 overflow-y-auto">
          <div className="flex flex-col items-start gap-3">
            {nodes.map((node, i) => {
              const cfg = NODE_TYPES[node.type] || NODE_TYPES.greeting;
              return (
                <div key={node.id} className="flex items-start gap-2 w-full">
                  <div
                    onClick={() => setSelected(node.id === selected ? null : node.id)}
                    className={`flex-1 border rounded-xl p-3 cursor-pointer transition-all ${cfg.color} ${selected === node.id ? 'ring-2 ring-white/20' : 'hover:brightness-110'}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{cfg.icon}</span>
                        <span className="text-xs font-semibold text-white">{cfg.label}</span>
                        <span className="text-xs text-gray-500">#{node.id.slice(-4)}</span>
                      </div>
                      <button onClick={e => { e.stopPropagation(); deleteNode(node.id); }} className="text-gray-600 hover:text-red-400 p-0.5">
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <p className="text-xs text-gray-300 mt-1 truncate">{node.text}</p>
                    {node.type === 'menu' && node.options && (
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {Object.entries(node.options).map(([k, v]) => (
                          <span key={k} className="text-xs bg-black/20 rounded px-2 py-0.5 font-mono">{k}: {v}</span>
                        ))}
                      </div>
                    )}
                    {node.type === 'transfer' && node.destination && (
                      <span className="text-xs text-gray-400 mt-1 block">→ Ext {node.destination}</span>
                    )}
                  </div>
                  {i < nodes.length - 1 && (
                    <div className="flex flex-col items-center pt-4">
                      <ArrowRight size={14} className="text-gray-600" />
                    </div>
                  )}
                </div>
              );
            })}
            {nodes.length === 0 && (
              <div className="w-full text-center py-16 text-gray-600">
                <Layers size={32} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">Add nodes from the left panel to build your IVR flow</p>
              </div>
            )}
          </div>
        </div>

        {/* Properties panel */}
        {sel && (
          <div className="w-64 flex-shrink-0 card p-4 space-y-3">
            <p className="text-xs font-semibold text-white">{NODE_TYPES[sel.type]?.icon} {NODE_TYPES[sel.type]?.label} Properties</p>
            <div>
              <label className="text-xs text-gray-400 block mb-1">Message / Script</label>
              <textarea className="input text-xs h-20 resize-none" value={sel.text} onChange={e => updateNode(sel.id, { text: e.target.value })} />
            </div>
            {sel.type === 'transfer' && (
              <div>
                <label className="text-xs text-gray-400 block mb-1">Transfer Destination (Extension)</label>
                <input className="input text-xs" placeholder="1001" value={sel.destination || ''} onChange={e => updateNode(sel.id, { destination: e.target.value })} />
              </div>
            )}
            {sel.type === 'menu' && (
              <div>
                <label className="text-xs text-gray-400 block mb-2">DTMF Options</label>
                {Array.from({ length: 3 }, (_, i) => String(i + 1)).map(key => (
                  <div key={key} className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-mono text-gray-400 w-6">#{key}</span>
                    <input className="input text-xs flex-1" placeholder={`Press ${key} label`} value={(sel.options || {})[key] || ''} onChange={e => updateNode(sel.id, { options: { ...(sel.options || {}), [key]: e.target.value } })} />
                  </div>
                ))}
              </div>
            )}
            <div>
              <label className="text-xs text-gray-400 block mb-1">Next Node ID</label>
              <select className="select text-xs" value={sel.next || ''} onChange={e => updateNode(sel.id, { next: e.target.value || null })}>
                <option value="">— End —</option>
                {nodes.filter(n => n.id !== sel.id).map(n => <option key={n.id} value={n.id}>{NODE_TYPES[n.type]?.label} #{n.id.slice(-4)}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
