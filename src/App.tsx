import { useState, useEffect, useRef } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CanvasProvider, useCanvas } from './contexts/CanvasContext';
import AuthForm from './components/auth/AuthForm';
import Dashboard from './pages/Dashboard';
import CanvasEditor from './pages/CanvasEditor';
import type { Canvas } from './types';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeCanvas, setActiveCanvas] = useState<Canvas | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  if (activeCanvas) {
    return (
      <CanvasProvider>
        <CanvasEditorLoader canvas={activeCanvas} onBack={() => setActiveCanvas(null)} />
      </CanvasProvider>
    );
  }

  return <Dashboard onOpenCanvas={(c) => setActiveCanvas(c)} />;
}

function CanvasEditorLoader({ canvas, onBack }: { canvas: Canvas; onBack: () => void }) {
  const { loadCanvas } = useCanvas();
  const [loaded, setLoaded] = useState(false);
  const loadingRef = useRef(false);

  useEffect(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    loadCanvas(canvas).then(() => setLoaded(true));
  }, [canvas, loadCanvas]);

  if (!loaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  return <CanvasEditor onBack={onBack} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
