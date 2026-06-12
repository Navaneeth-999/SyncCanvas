import { Eye, EyeOff, Lock, Unlock, Trash2 } from 'lucide-react';
import { useCanvas } from '../../contexts/CanvasContext';
import { cn } from '../../lib/utils';

export default function LayersPanel() {
  const { elements, selectedIds, selectElements, updateElement, deleteElement } = useCanvas();

  const sorted = [...elements].sort((a, b) => b.order - a.order);

  return (
    <div className="w-56 bg-white border-l border-slate-200 flex flex-col shadow-sm">
      <div className="p-3 border-b border-slate-100">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Layers</h3>
      </div>
      <div className="flex-1 overflow-y-auto">
        {sorted.length === 0 && (
          <p className="text-xs text-slate-400 p-4 text-center">No elements yet. Start drawing!</p>
        )}
        {sorted.map((el) => {
          const isSelected = selectedIds.includes(el.id);
          return (
            <div
              key={el.id}
              onClick={() => selectElements([el.id])}
              className={cn(
                'flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors group border-l-2',
                isSelected
                  ? 'bg-blue-50 border-l-blue-500'
                  : 'border-l-transparent hover:bg-slate-50',
              )}
            >
              <div
                className="w-4 h-4 rounded-sm border border-slate-300 flex-shrink-0"
                style={{ backgroundColor: el.fill !== 'transparent' ? el.fill : el.stroke }}
              />
              <span className="flex-1 text-sm text-slate-700 truncate">
                {el.kind === 'text' ? el.text?.slice(0, 20) || 'Text' : el.kind.charAt(0).toUpperCase() + el.kind.slice(1)}
              </span>
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => { e.stopPropagation(); updateElement(el.id, { visible: !el.visible }); }}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  {el.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); updateElement(el.id, { locked: !el.locked }); }}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  {el.locked ? <Lock size={12} /> : <Unlock size={12} />}
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteElement(el.id); }}
                  className="p-1 text-slate-400 hover:text-red-500"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
