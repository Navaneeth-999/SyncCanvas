import Header from '../components/layout/Header';
import Toolbar from '../components/layout/Toolbar';
import StylePanel from '../components/layout/StylePanel';
import LayersPanel from '../components/panels/LayersPanel';
import CanvasBoard from '../components/canvas/CanvasBoard';

interface CanvasEditorProps {
  onBack: () => void;
}

export default function CanvasEditor(_props: CanvasEditorProps) {
  return (
    <div className="h-screen flex flex-col bg-slate-100 overflow-hidden">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Toolbar />
        <CanvasBoard />
        <div className="flex flex-col">
          <StylePanel />
          <LayersPanel />
        </div>
      </div>
    </div>
  );
}
