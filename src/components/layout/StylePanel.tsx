import { useCanvas } from '../../contexts/CanvasContext';

const colorPresets = [
  '#1e293b', '#475569', '#94a3b8',
  '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#06b6d4', '#3b82f6',
  '#8b5cf6', '#ec4899', '#f43f5e',
];

export default function StylePanel() {
  const { strokeColor, setStrokeColor, fillColor, setFillColor, strokeWidth, setStrokeWidth } = useCanvas();

  return (
    <div className="w-56 bg-white border-l border-slate-200 p-4 flex flex-col gap-5 shadow-sm">
      <div>
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">Stroke</label>
        <div className="flex items-center gap-2 mb-2">
          <input
            type="color"
            value={strokeColor === 'transparent' ? '#000000' : strokeColor}
            onChange={(e) => setStrokeColor(e.target.value)}
            className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
          />
          <input
            type="text"
            value={strokeColor}
            onChange={(e) => setStrokeColor(e.target.value)}
            className="flex-1 px-2 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {colorPresets.map((color) => (
            <button
              key={color}
              onClick={() => setStrokeColor(color)}
              className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
              style={{ backgroundColor: color, borderColor: strokeColor === color ? '#3b82f6' : 'transparent' }}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">Fill</label>
        <div className="flex items-center gap-2 mb-2">
          <input
            type="color"
            value={fillColor === 'transparent' ? '#ffffff' : fillColor}
            onChange={(e) => setFillColor(e.target.value)}
            className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
          />
          <input
            type="text"
            value={fillColor}
            onChange={(e) => setFillColor(e.target.value)}
            className="flex-1 px-2 py-1.5 text-sm border border-slate-200 rounded-md font-mono"
          />
        </div>
        <button
          onClick={() => setFillColor('transparent')}
          className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
        >
          No fill
        </button>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">
          Stroke Width: {strokeWidth}px
        </label>
        <input
          type="range"
          min={1}
          max={20}
          value={strokeWidth}
          onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="w-full accent-blue-500"
        />
      </div>
    </div>
  );
}
