import { LogOut, Wifi, WifiOff, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCanvas } from '../../contexts/CanvasContext';

export default function Header() {
  const { user, signOut } = useAuth();
  const { canvas, zoom, setZoom, isOnline, setViewport } = useCanvas();

  const zoomPercent = Math.round(zoom * 100);

  const fitToScreen = () => {
    setViewport(0, 0);
    setZoom(1);
  };

  return (
    <header className="h-12 bg-white border-b border-slate-200 flex items-center justify-between px-4 shadow-sm z-20">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-xs">SC</span>
          </div>
          <span className="text-sm font-semibold text-slate-700">SyncCanvas</span>
        </div>
        {canvas && (
          <span className="text-sm text-slate-400">/ {canvas.name}</span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${isOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
          {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
          {isOnline ? 'Online' : 'Offline'}
        </div>

        <div className="flex items-center gap-1 bg-slate-100 rounded-lg px-1 py-0.5">
          <button onClick={() => setZoom(zoom * 0.9)} className="p-1.5 text-slate-500 hover:text-slate-700 transition-colors">
            <ZoomOut size={14} />
          </button>
          <span className="text-xs font-mono text-slate-600 w-10 text-center">{zoomPercent}%</span>
          <button onClick={() => setZoom(zoom * 1.1)} className="p-1.5 text-slate-500 hover:text-slate-700 transition-colors">
            <ZoomIn size={14} />
          </button>
          <button onClick={fitToScreen} className="p-1.5 text-slate-500 hover:text-slate-700 transition-colors ml-0.5">
            <Maximize2 size={14} />
          </button>
        </div>

        {user && (
          <div className="flex items-center gap-2 ml-2 pl-2 border-l border-slate-200">
            <span className="text-xs text-slate-500 max-w-[140px] truncate">{user.email}</span>
            <button
              onClick={signOut}
              className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
