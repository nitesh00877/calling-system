import { useEffect, useState, useRef } from 'react';
import { PhoneOff, Phone, X } from 'lucide-react';

export default function CallScreen({ call, onClose }) {
  const { number, name, call: session } = call || {};
  const [timer, setTimer] = useState(0);
  const [status, setStatus] = useState('dialing');

  useEffect(() => {
    if (!session) return;
    const start = Date.now();
    const interval = setInterval(() => setTimer(Math.floor((Date.now() - start) / 1000)), 1000);

    const handleAccepted = () => setStatus('connected');
    const handleEnded = () => {
      setStatus('ended');
      clearInterval(interval);
    };
    const handleFailed = () => {
      setStatus('failed');
      clearInterval(interval);
    };
    session.on('accepted', handleAccepted);
    session.on('ended', handleEnded);
    session.on('failed', handleFailed);

    return () => {
      clearInterval(interval);
      session.off('accepted', handleAccepted);
      session.off('ended', handleEnded);
      session.off('failed', handleFailed);
    };
  }, [session]);

  const fmt = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
  };

  const hangup = () => {
    if (session) session.terminate();
    onClose();
  };

  // Drag state
  const panelRef = useRef(null);
  const [position, setPosition] = useState({ top: '20%', left: 'calc(100% - 320px)' });
  const dragData = useRef({ offsetX: 0, offsetY: 0, dragging: false });

  const onMouseDown = (e) => {
    dragData.current.dragging = true;
    const rect = panelRef.current.getBoundingClientRect();
    dragData.current.offsetX = e.clientX - rect.left;
    dragData.current.offsetY = e.clientY - rect.top;
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const onMouseMove = (e) => {
    if (!dragData.current.dragging) return;
    const newLeft = e.clientX - dragData.current.offsetX;
    const newTop = e.clientY - dragData.current.offsetY;
    setPosition({ top: `${newTop}px`, left: `${newLeft}px` });
  };

  const onMouseUp = () => {
    dragData.current.dragging = false;
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
  };

  return (
    <div
      ref={panelRef}
      onMouseDown={onMouseDown}
      style={{ position: 'fixed', top: position.top, left: position.left, cursor: 'move', zIndex: 1000 }}
      className="bg-gray-900 text-gray-200 p-4 rounded-lg shadow-lg w-80"
    >
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-lg font-semibold">Call Details</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          <X size={20} />
        </button>
      </div>
      <div className="flex flex-col gap-2 mb-2">
        <span className="text-gray-400">Name</span>
        <span className="font-medium text-gray-200">{name || '—'}</span>
      </div>
      <div className="flex flex-col gap-2 mb-2">
        <span className="text-gray-400">Number</span>
        <span className="font-mono text-primary-400">{number}</span>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-gray-400">Status</span>
        <span className={`font-mono ${status === 'connected' ? 'text-emerald-400' : status === 'failed' ? 'text-red-400' : 'text-yellow-400'}`}>
          {status}
        </span>
      </div>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-gray-400">Duration</span>
        <span className="font-mono text-gray-200">{fmt(timer)}</span>
      </div>
      <div className="flex justify-end space-x-2">
        <button onClick={hangup} className="btn-danger flex items-center gap-1">
          <PhoneOff size={14} /> Hangup
        </button>
      </div>
    </div>
  );
}
