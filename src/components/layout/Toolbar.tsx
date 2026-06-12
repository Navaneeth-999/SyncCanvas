import {
  MousePointer2,
  Hand,
  Square,
  Circle,
  Minus,
  MoveRight,
  Type,
  Pencil,
  Eraser,
} from 'lucide-react';
import { useCanvas } from '../../contexts/CanvasContext';
import type { ToolType } from '../../types';
import { cn } from '../../lib/utils';

const tools: { type: ToolType; icon: typeof MousePointer2; label: string }[] = [
  { type: 'select', icon: MousePointer2, label: 'Select (V)' },
  { type: 'pan', icon: Hand, label: 'Pan (H)' },
  { type: 'rectangle', icon: Square, label: 'Rectangle (R)' },
  { type: 'ellipse', icon: Circle, label: 'Ellipse (E)' },
  { type: 'line', icon: Minus, label: 'Line (L)' },
  { type: 'arrow', icon: MoveRight, label: 'Arrow (A)' },
  { type: 'text', icon: Type, label: 'Text (T)' },
  { type: 'pencil', icon: Pencil, label: 'Pencil (P)' },
  { type: 'eraser', icon: Eraser, label: 'Eraser (X)' },
];

const shortcuts: Record<string, ToolType> = {
  v: 'select',
  h: 'pan',
  r: 'rectangle',
  e: 'ellipse',
  l: 'line',
  a: 'arrow',
  t: 'text',
  p: 'pencil',
  x: 'eraser',
};

export default function Toolbar() {
  const { activeTool, setActiveTool } = useCanvas();

  // Keyboard shortcuts
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const tool = shortcuts[e.key.toLowerCase()];
      if (tool) setActiveTool(tool);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setActiveTool]);

  return (
    <div className="flex flex-col gap-1 p-2 bg-white border-r border-slate-200 shadow-sm">
      {tools.map(({ type, icon: Icon, label }) => (
        <button
          key={type}
          onClick={() => setActiveTool(type)}
          className={cn(
            'p-2.5 rounded-lg transition-all duration-150 group relative',
            activeTool === type
              ? 'bg-blue-50 text-blue-600 shadow-sm'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700',
          )}
          title={label}
        >
          <Icon size={20} strokeWidth={activeTool === type ? 2.2 : 1.8} />
          <span className="absolute left-full ml-2 px-2 py-1 text-xs font-medium bg-slate-800 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            {label}
          </span>
        </button>
      ))}
    </div>
  );
}

// Need React import for useEffect
import React from 'react';
