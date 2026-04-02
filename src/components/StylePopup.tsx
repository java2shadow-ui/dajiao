import React, { useState } from 'react';
import { 
  Pipette, Minus, Type, Trash2, MoreVertical, 
  Check, X
} from 'lucide-react';
import { Entity, LineStyle } from '../lib/engine';

interface StylePopupProps {
  entity: Entity;
  position: { x: number, y: number };
  onUpdate: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const COLORS = [
  '#f8fafc', '#cbd5e1', '#94a3b8', '#64748b', '#334155',
  '#ffffff', '#dbeafe', '#93c5fd', '#3b82f6', '#1e3a8a',
  '#f59e0b', '#f97316', '#f43f5e', '#e11d48', '#dc2626',
  '#6ee7b7', '#10b981', '#38bdf8', '#2563eb', '#9333ea'
];

const LINE_STYLES: { label: string, value: LineStyle, dash: number[] }[] = [
  { label: '实线', value: 'solid', dash: [] },
  { label: '虚线', value: 'dashed', dash: [10, 5] },
  { label: '点线', value: 'dotted', dash: [2, 4] },
  { label: '点划线', value: 'dashdot', dash: [10, 5, 2, 5] },
  { label: '点划点线', value: 'dashdotdot', dash: [10, 5, 2, 5, 2, 5] },
];

export default function StylePopup({ entity, position, onUpdate, onDelete, onClose }: StylePopupProps) {
  const [activeTab, setActiveTab] = useState<'color' | 'line' | 'label' | null>('color');

  const stopPropagation = (e: React.MouseEvent | React.PointerEvent) => e.stopPropagation();

  return (
    <div 
      className="absolute z-50 bg-white/95 backdrop-blur-sm rounded-lg shadow-xl border border-gray-100 flex flex-col"
      style={{ 
        left: position.x, 
        top: position.y,
        transform: 'translate(-50%, 12px)',
        width: '220px'
      }}
      onPointerDown={stopPropagation}
      onMouseDown={e => e.stopPropagation()}
    >
      {/* Mini Toolbar */}
      <div className="flex items-center gap-0.5 p-1 border-b border-gray-50">
        <button 
          onClick={() => setActiveTab('color')}
          className={`p-1.5 rounded-md transition-colors ${activeTab === 'color' ? 'bg-emerald-50 text-emerald-600' : 'text-gray-500 hover:bg-gray-50'}`}
          title="颜色与透明度"
        >
          <Pipette size={16} />
        </button>
        <button 
          onClick={() => setActiveTab('line')}
          className={`p-1.5 rounded-md transition-colors ${activeTab === 'line' ? 'bg-emerald-50 text-emerald-600' : 'text-gray-500 hover:bg-gray-50'}`}
          title="粗细与样式"
        >
          <Minus size={16} />
        </button>
        <button 
          onClick={() => {
            entity.labelVisible = !entity.labelVisible;
            onUpdate();
          }}
          className={`p-1.5 rounded-md transition-colors ${entity.labelVisible ? 'bg-emerald-50 text-emerald-600' : 'text-gray-500 hover:bg-gray-50'}`}
          title="显示标签"
        >
          <Type size={16} />
        </button>
        <div className="flex-1" />
        <button 
          onClick={onDelete}
          className="p-1.5 rounded-md text-red-400 hover:bg-red-50 transition-colors"
          title="删除"
        >
          <Trash2 size={16} />
        </button>
        <button onClick={onClose} className="p-1.5 rounded-md text-gray-300 hover:text-gray-500">
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="p-2">
        {activeTab === 'color' && (
          <div className="space-y-3">
            <div className="grid grid-cols-5 gap-1.5">
              {COLORS.slice(5).map(c => ( // Use a subset of colors for compactness
                <button
                  key={c}
                  onClick={() => {
                    entity.color = c;
                    onUpdate();
                  }}
                  className={`w-7 h-7 rounded-full border transition-transform hover:scale-110 flex items-center justify-center ${entity.color === c ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-gray-100'}`}
                  style={{ backgroundColor: c }}
                >
                  {entity.color === c && <Check size={12} className={c === '#ffffff' ? 'text-black' : 'text-white'} />}
                </button>
              ))}
            </div>
            
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[10px] text-gray-400">
                <span>线条透明度</span>
                <span>{Math.round(entity.opacity * 100)}%</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.01" 
                value={entity.opacity}
                onChange={(e) => {
                  entity.opacity = parseFloat(e.target.value);
                  onUpdate();
                }}
                className="w-full h-1 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />

              {(entity.type === 'circle' || entity.type === 'polygon') && (
                <>
                  <div className="flex items-center justify-between text-[10px] text-gray-400">
                    <span>填充透明度</span>
                    <span>{Math.round(entity.fillOpacity * 100)}%</span>
                  </div>
                  <input 
                    type="range" min="0" max="1" step="0.01" 
                    value={entity.fillOpacity}
                    onChange={(e) => {
                      entity.fillOpacity = parseFloat(e.target.value);
                      onUpdate();
                    }}
                    className="w-full h-1 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                  />
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'line' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-gray-400">
                <span>线宽</span>
                <span>{entity.lineWidth.toFixed(1)}</span>
              </div>
              <input 
                type="range" min="0.5" max="8" step="0.5" 
                value={entity.lineWidth}
                onChange={(e) => {
                  entity.lineWidth = parseFloat(e.target.value);
                  onUpdate();
                }}
                className="w-full h-1 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-1">
              {LINE_STYLES.map(style => (
                <button
                  key={style.value}
                  onClick={() => {
                    entity.lineStyle = style.value;
                    onUpdate();
                  }}
                  className={`flex flex-col items-center gap-1 p-1 rounded-md border transition-all ${entity.lineStyle === style.value ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-50 hover:bg-gray-50 text-gray-400'}`}
                >
                  <svg width="30" height="6" className="overflow-visible">
                    <line 
                      x1="0" y1="3" x2="30" y2="3" 
                      stroke="currentColor" 
                      strokeWidth="1.5" 
                      strokeDasharray={style.dash.map(d => d * 0.6).join(',')} 
                    />
                  </svg>
                  <span className="text-[9px]">{style.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
