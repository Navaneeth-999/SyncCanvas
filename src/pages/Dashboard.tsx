import { useEffect, useState } from 'react';
import { Plus, FileText, Trash2, Globe, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { saveCanvasLocal, getLocalCanvases } from '../lib/storage';
import type { Canvas } from '../types';

interface DashboardProps {
  onOpenCanvas: (canvas: Canvas) => void;
}

export default function Dashboard({ onOpenCanvas }: DashboardProps) {
  const { user } = useAuth();
  const [canvases, setCanvases] = useState<Canvas[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    loadCanvases();
  }, [user]);

  const loadCanvases = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('canvases')
        .select('*')
        .order('updated_at', { ascending: false });
      if (data) {
        setCanvases(data as Canvas[]);
        for (const c of data) await saveCanvasLocal(c as Canvas);
      }
    } catch {
      const local = await getLocalCanvases();
      setCanvases(local);
    }
    setLoading(false);
  };

  const createCanvas = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('canvases')
        .insert({ name: newName.trim() })
        .select()
        .single();
      if (error) throw error;
      if (data) {
        const newCanvas = data as Canvas;
        await saveCanvasLocal(newCanvas);
        setCanvases((prev) => [newCanvas, ...prev]);
        setShowCreate(false);
        setNewName('');
      }
    } catch (err) {
      console.error('Failed to create canvas:', err);
    }
    setCreating(false);
  };

  const deleteCanvas = async (id: string) => {
    await supabase.from('canvases').delete().eq('id', id);
    setCanvases((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
                <span className="text-white font-bold text-sm">SC</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-800">SyncCanvas</h1>
            </div>
            <p className="text-sm text-slate-500">Your collaborative canvas workspace</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-cyan-400 text-white rounded-xl text-sm font-semibold hover:from-blue-600 hover:to-cyan-500 transition-all shadow-md shadow-blue-200"
          >
            <Plus size={16} /> New Canvas
          </button>
        </div>

        {showCreate && (
          <div className="mb-8 bg-white rounded-2xl p-6 shadow-lg shadow-slate-200/50 border border-slate-100">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Create New Canvas</h3>
            <div className="flex gap-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createCanvas()}
                placeholder="Canvas name..."
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <button
                onClick={createCanvas}
                disabled={creating}
                className="px-5 py-2.5 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors"
              >
                {creating ? 'Creating...' : 'Create'}
              </button>
              <button
                onClick={() => { setShowCreate(false); setNewName(''); }}
                className="px-4 py-2.5 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-48 animate-pulse border border-slate-100" />
            ))}
          </div>
        ) : canvases.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <FileText size={32} className="text-slate-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700 mb-2">No canvases yet</h3>
            <p className="text-sm text-slate-500 mb-6">Create your first canvas to get started</p>
            <button
              onClick={() => setShowCreate(true)}
              className="px-6 py-2.5 bg-blue-500 text-white rounded-xl text-sm font-semibold hover:bg-blue-600 transition-colors"
            >
              Create Canvas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {canvases.map((canvas) => (
              <div
                key={canvas.id}
                onClick={() => onOpenCanvas(canvas)}
                className="bg-white rounded-2xl border border-slate-100 shadow-lg shadow-slate-200/30 hover:shadow-xl hover:shadow-blue-100/50 hover:-translate-y-0.5 transition-all cursor-pointer group overflow-hidden"
              >
                <div className="h-28 bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center relative">
                  {canvas.isPublic ? (
                    <Globe size={20} className="text-blue-400 absolute top-3 right-3" />
                  ) : (
                    <Lock size={20} className="text-slate-300 absolute top-3 right-3" />
                  )}
                  <div className="w-16 h-12 border-2 border-slate-200 rounded-lg flex items-center justify-center">
                    <div className="w-6 h-4 bg-blue-100 rounded-sm" />
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="text-sm font-semibold text-slate-700 group-hover:text-blue-600 transition-colors mb-1">
                    {canvas.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {new Date(canvas.updatedAt).toLocaleDateString()}
                  </p>
                  <div className="flex justify-end mt-3">
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteCanvas(canvas.id); }}
                      className="p-1.5 text-slate-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
