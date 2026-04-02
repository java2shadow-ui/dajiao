import React, { useState } from 'react';
import { X, Trash2, Settings, Palette, Tag, Grid, Move, Eye, EyeOff } from 'lucide-react';
import { Entity, FunctionPlot, engine } from '../lib/engine';

interface SettingsSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  target: 'COORDINATES' | 'ENTITY' | null;
  selectedEntity: Entity | null;
  showGrid: boolean;
  setShowGrid: (v: boolean) => void;
  showAxes: boolean;
  setShowAxes: (v: boolean) => void;
  forceRender: () => void;
  onEditFunction: (id: string) => void;
}

export default function SettingsSidebar({
  isOpen,
  onClose,
  target,
  selectedEntity,
  showGrid,
  setShowGrid,
  showAxes,
  setShowAxes,
  forceRender,
  onEditFunction
}: SettingsSidebarProps) {
  const [activeTab, setActiveTab] = useState<string>('basic');

  if (!isOpen) return null;

  const renderCoordinateSettings = () => {
    const tabs = [
      { id: 'bg', label: '背景', icon: <Palette size={16} /> },
      { id: 'axes', label: '坐标轴', icon: <Move size={16} /> },
      { id: 'grid', label: '网格', icon: <Grid size={16} /> },
    ];

    const [coordTab, setCoordTab] = useState('axes');

    return (
      <div className="flex flex-col h-full">
        <div className="flex border-b border-gray-200">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setCoordTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-all ${
                coordTab === tab.id ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          {coordTab === 'bg' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-gray-800">背景设置</h3>
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">背景颜色</label>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                  <input type="color" defaultValue="#ffffff" className="w-8 h-8 rounded cursor-pointer" />
                  <span className="text-sm font-mono text-gray-600">#FFFFFF</span>
                </div>
              </div>
            </div>
          )}

          {coordTab === 'axes' && (
            <div className="space-y-6">
              <h3 className="text-sm font-bold text-gray-800">坐标轴设置</h3>
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={showAxes}
                    onChange={(e) => setShowAxes(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">显示 X 轴</span>
                </label>
                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={showAxes}
                    onChange={(e) => setShowAxes(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">显示 Y 轴</span>
                </label>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">坐标轴颜色</label>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                  <input type="color" defaultValue="#9ca3af" className="w-8 h-8 rounded cursor-pointer" />
                  <span className="text-sm font-mono text-gray-600">#9CA3AF</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">箭头显示</label>
                <div className="flex bg-gray-100 p-1 rounded-xl">
                  <button className="flex-1 py-1.5 text-xs font-medium text-gray-500">双向</button>
                  <button className="flex-1 py-1.5 text-xs font-medium bg-white rounded-lg shadow-sm">正向</button>
                  <button className="flex-1 py-1.5 text-xs font-medium text-gray-500">不显示</button>
                </div>
              </div>
            </div>
          )}

          {coordTab === 'grid' && (
            <div className="space-y-6">
              <h3 className="text-sm font-bold text-gray-800">网格设置</h3>
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={showGrid}
                    onChange={(e) => setShowGrid(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">显示网格</span>
                </label>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">网格颜色</label>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                  <input type="color" defaultValue="#f3f4f6" className="w-8 h-8 rounded cursor-pointer" />
                  <span className="text-sm font-mono text-gray-600">#F3F4F6</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">网格范围</label>
                <select className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500">
                  <option>默认</option>
                  <option>全屏</option>
                  <option>自定义</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">间距</label>
                <div className="flex bg-gray-100 p-1 rounded-xl">
                  <button className="flex-1 py-1.5 text-xs font-medium bg-white rounded-lg shadow-sm">自动</button>
                  <button className="flex-1 py-1.5 text-xs font-medium text-gray-500">固定</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderEntitySettings = () => {
    if (!selectedEntity) return null;

    const tabs = [
      { id: 'basic', label: '基础', icon: <Settings size={16} /> },
      { id: 'style', label: '样式', icon: <Palette size={16} /> },
      { id: 'label', label: '标签', icon: <Tag size={16} /> },
    ];

    const isFunction = selectedEntity instanceof FunctionPlot;

    return (
      <div className="flex flex-col h-full">
        <div className="flex border-b border-gray-200">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-all ${
                activeTab === tab.id ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          {activeTab === 'basic' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">ID</label>
                <input
                  type="text"
                  value={selectedEntity.id}
                  readOnly
                  className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-sm font-mono text-gray-500"
                />
              </div>

              {isFunction && (
                <div className="space-y-2">
                  <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">定义</label>
                  <div className="flex gap-2">
                    <div className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-mono text-blue-600">
                      y = {(selectedEntity as FunctionPlot).expression}
                    </div>
                    <button
                      onClick={() => onEditFunction(selectedEntity.id)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
                    >
                      编辑
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-gray-100 space-y-3">
                <button
                  onClick={() => {
                    selectedEntity.visible = !selectedEntity.visible;
                    forceRender();
                  }}
                  className="w-full flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors"
                >
                  <span className="text-sm font-medium text-gray-700">显示元素</span>
                  {selectedEntity.visible ? <Eye size={18} className="text-blue-600" /> : <EyeOff size={18} className="text-gray-400" />}
                </button>

                <button
                  onClick={() => {
                    selectedEntity.locked = !selectedEntity.locked;
                    forceRender();
                  }}
                  className="w-full flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors"
                >
                  <span className="text-sm font-medium text-gray-700">锁定元素</span>
                  <div className={`w-10 h-6 rounded-full transition-colors relative ${selectedEntity.locked ? 'bg-blue-600' : 'bg-gray-300'}`}>
                    <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${selectedEntity.locked ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                </button>

                <button
                  onClick={() => {
                    engine.saveState();
                    engine.removeEntity(selectedEntity.id);
                    onClose();
                    forceRender();
                  }}
                  className="w-full flex items-center justify-center gap-2 p-3 bg-red-50 text-red-600 rounded-xl border border-red-100 hover:bg-red-100 transition-colors font-medium text-sm"
                >
                  <Trash2 size={18} />
                  删除元素
                </button>
              </div>
            </div>
          )}

          {activeTab === 'style' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">颜色</label>
                <div className="grid grid-cols-5 gap-2">
                  {['#2563eb', '#f59e0b', '#16a34a', '#dc2626', '#9333ea', '#4b5563', '#000000'].map(c => (
                    <button
                      key={c}
                      onClick={() => {
                        selectedEntity.color = c;
                        forceRender();
                      }}
                      className={`w-full aspect-square rounded-lg border-2 transition-all ${
                        selectedEntity.color === c ? 'border-blue-600 scale-110 shadow-md' : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <div className="relative w-full aspect-square">
                    <input
                      type="color"
                      value={selectedEntity.color}
                      onChange={(e) => {
                        selectedEntity.color = e.target.value;
                        forceRender();
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div 
                      className="w-full h-full rounded-lg border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-400"
                      style={{ backgroundColor: selectedEntity.color }}
                    >
                      +
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">线宽 ({selectedEntity.lineWidth})</label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={selectedEntity.lineWidth}
                  onChange={(e) => {
                    selectedEntity.lineWidth = parseInt(e.target.value);
                    forceRender();
                  }}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">不透明度 ({Math.round(selectedEntity.opacity * 100)}%)</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={selectedEntity.opacity}
                  onChange={(e) => {
                    selectedEntity.opacity = parseFloat(e.target.value);
                    forceRender();
                  }}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>
            </div>
          )}

          {activeTab === 'label' && (
            <div className="space-y-6">
              <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                <input
                  type="checkbox"
                  checked={selectedEntity.labelVisible}
                  onChange={(e) => {
                    selectedEntity.labelVisible = e.target.checked;
                    forceRender();
                  }}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">显示标签</span>
              </label>

              <div className="space-y-2">
                <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">标签内容</label>
                <div className="flex bg-gray-100 p-1 rounded-xl">
                  <button className="flex-1 py-1.5 text-xs font-medium bg-white rounded-lg shadow-sm">文本模式</button>
                  <button className="flex-1 py-1.5 text-xs font-medium text-gray-500">LaTeX模式</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="absolute top-0 right-0 h-full w-80 bg-white border-l border-gray-200 shadow-2xl z-20 flex flex-col animate-in slide-in-from-right duration-300">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          {target === 'COORDINATES' ? <Grid size={20} className="text-blue-600" /> : <Settings size={20} className="text-blue-600" />}
          {target === 'COORDINATES' ? '坐标系设置' : '元素设置'}
        </h2>
        <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
          <X size={20} className="text-gray-500" />
        </button>
      </div>

      <div className="flex-1 overflow-hidden">
        {target === 'COORDINATES' ? renderCoordinateSettings() : renderEntitySettings()}
      </div>

      <div className="p-4 border-t border-gray-100 bg-gray-50/50">
        <button className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl shadow-lg shadow-blue-200 font-bold text-sm flex items-center justify-center gap-2 hover:scale-[1.02] transition-all active:scale-95">
          <div className="w-6 h-6 bg-white/20 rounded-lg flex items-center justify-center">
            <Settings size={14} />
          </div>
          AI 作图
        </button>
      </div>
    </div>
  );
}
