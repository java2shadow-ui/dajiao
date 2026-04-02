import React from 'react';
import { 
  MousePointer2, Dot, Minus, Spline, Circle, 
  Triangle, Trash2, Grid3X3, Axis3d, Ruler, Scissors, PenLine, Undo, FlipHorizontal,
  Square, FunctionSquare, SlidersHorizontal, Eye, EyeOff, Hash, Type, ArrowUpRight,
  ChevronRight, Compass
} from 'lucide-react';
import { engine, Point } from '../lib/engine';

type ToolType = 'SELECT' | 'POINT' | 'SEGMENT' | 'LINE' | 'RAY' | 'CIRCLE' | 'CIRCLE_RADIUS' | 'COMPASS' | 'MIDPOINT' | 'PERPENDICULAR' | 'PARALLEL' | 'INTERSECT' | 'POLYGON' | 'ANGLE' | 'ANGLE_FIXED' | 'REFLECTION' | 'DELETE' | 'BOX_SELECT' | 'FUNCTION' | 'SLIDER' | 'TOGGLE_LABEL' | 'TOGGLE_VISIBLE' | 'CHANGE_ID' | 'TEXT' | 'SEGMENT_LENGTH' | 'POLYLINE';

interface ToolbarProps {
  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;
  showGrid: boolean;
  setShowGrid: (show: boolean) => void;
  showAxes: boolean;
  setShowAxes: (show: boolean) => void;
  onClear: () => void;
  onUndo: () => void;
  isDrawingAuxiliary: boolean;
  setIsDrawingAuxiliary: (val: boolean) => void;
  selectedColor: string;
  setSelectedColor: (color: string) => void;
  forceRender: () => void;
  onAddFunction: () => void;
}

interface ToolItem {
  id: ToolType | string;
  icon: React.ReactNode;
  label: string;
  action?: () => void;
  title?: string;
}

interface ToolCategory {
  title: string;
  tools: ToolItem[];
}

export default function Toolbar({ 
  activeTool, setActiveTool, 
  showGrid, setShowGrid, 
  showAxes, setShowAxes,
  onClear, onUndo,
  isDrawingAuxiliary, setIsDrawingAuxiliary,
  selectedColor, setSelectedColor,
  forceRender,
  onAddFunction
}: ToolbarProps) {
  
  const colors = [
    { name: '蓝色', value: '#2563eb' },
    { name: '红色', value: '#dc2626' },
    { name: '绿色', value: '#16a34a' },
    { name: '橙色', value: '#ea580c' },
    { name: '紫色', value: '#9333ea' },
    { name: '黑色', value: '#000000' },
  ];

  const [isShortcutEnabled, setIsShortcutEnabled] = React.useState(true);

  const categories: ToolCategory[] = [
    {
      title: '基础工具',
      tools: [
        { id: 'SELECT', icon: <MousePointer2 size={20} />, label: '移动' },
        { id: 'BOX_SELECT', icon: <Square size={20} className="border-dashed" />, label: '框选' },
        { id: 'POINT', icon: <Dot size={24} />, label: '选点' },
        { id: 'LINE', icon: <Spline size={20} />, label: '直线' },
        { id: 'SEGMENT', icon: <Minus size={20} />, label: '线段' },
        { id: 'CIRCLE', icon: <Circle size={20} />, label: '圆' },
        { id: 'POLYGON', icon: <Triangle size={20} />, label: '多边形' },
        { id: 'FUNCTION', icon: <FunctionSquare size={20} />, label: '函数', action: () => {
          setActiveTool('FUNCTION');
          onAddFunction();
        }},
        { id: 'SLIDER', icon: <SlidersHorizontal size={20} />, label: '滑动条' },
      ]
    },
    {
      title: '编辑',
      tools: [
        { id: 'TOGGLE_LABEL', icon: <Eye size={20} />, label: '显示/隐藏标签', action: () => {
          const selected = Array.from(engine.entities.values()).filter(e => e.selected);
          if (selected.length > 0) {
            const anyShowing = selected.some(e => e.labelVisible);
            selected.forEach(e => e.labelVisible = !anyShowing);
            forceRender();
          }
        }},
        { id: 'TOGGLE_VISIBLE', icon: <EyeOff size={20} />, label: '显示/隐藏对象', action: () => {
          const selected = Array.from(engine.entities.values()).filter(e => e.selected);
          if (selected.length > 0) {
            const anyShowing = selected.some(e => e.visible);
            selected.forEach(e => e.visible = !anyShowing);
            forceRender();
          }
        }},
        { id: 'CHANGE_ID', icon: <Hash size={20} />, label: '变更ID' },
        { id: 'DELETE', icon: <Trash2 size={20} />, label: '删除' },
        { id: 'TEXT', icon: <Type size={20} />, label: '文本' },
      ]
    },
    {
      title: '直尺',
      tools: [
        { id: 'LINE', icon: <Spline size={20} />, label: '直线' },
        { id: 'RAY', icon: <ArrowUpRight size={20} />, label: '射线' },
        { id: 'SEGMENT', icon: <Minus size={20} />, label: '线段' },
        { id: 'SEGMENT_LENGTH', icon: <Ruler size={20} />, label: '线段输入长度' },
        { id: 'POLYLINE', icon: <ChevronRight size={20} />, label: '折线' },
      ]
    },
    {
      title: '圆规',
      tools: [
        { id: 'CIRCLE', icon: <Circle size={20} />, label: '圆' },
        { id: 'CIRCLE_RADIUS', icon: <Circle size={20} className="opacity-70" />, label: '圆心和半径' },
        { id: 'COMPASS', icon: <Compass size={20} />, label: '圆规' },
      ]
    },
    {
      title: '测量',
      tools: [
        { id: 'ANGLE', icon: <Triangle size={20} className="rotate-90" />, label: '角度' },
        { id: 'ANGLE_FIXED', icon: <div className="relative"><Triangle size={20} className="rotate-90" /><span className="absolute -bottom-1 -right-1 text-[8px] font-bold">°</span></div>, label: '固定角', title: '输入大小' },
      ]
    }
  ];

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-full shadow-sm z-10 overflow-y-auto custom-scrollbar">
      <div className="p-4 flex flex-col gap-8">
        {categories.map((category, catIdx) => (
          <div key={catIdx} className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-gray-800 px-1">{category.title}</h3>
            <div className="grid grid-cols-3 gap-y-4 gap-x-2">
              {category.tools.map((tool, toolIdx) => (
                <button
                  key={toolIdx}
                  title={(tool as any).title}
                  onClick={() => {
                    if (tool.action) {
                      tool.action();
                    } else if (typeof tool.id === 'string' && categories.some(c => c.tools.some(t => t.id === tool.id))) {
                      setActiveTool(tool.id as ToolType);
                    }
                  }}
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all group ${
                    activeTool === tool.id 
                      ? 'bg-blue-50 text-blue-600' 
                      : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
                  }`}
                >
                  <div className={`p-2 rounded-md transition-colors ${activeTool === tool.id ? 'bg-blue-100' : 'group-hover:bg-gray-100'}`}>
                    {tool.icon}
                  </div>
                  <span className="text-[10px] text-center leading-tight break-words w-full px-1">
                    {tool.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto p-4 border-t border-gray-100 bg-gray-50/50">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium text-gray-500">绘图颜色</span>
            <div className="flex gap-1.5">
              {colors.map(color => (
                <button
                  key={color.value}
                  onClick={() => setSelectedColor(color.value)}
                  className={`w-4 h-4 rounded-full border transition-transform hover:scale-110 ${selectedColor === color.value ? 'border-gray-400 scale-125 ring-1 ring-gray-300' : 'border-transparent'}`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setIsDrawingAuxiliary(!isDrawingAuxiliary)}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs transition-colors ${
                isDrawingAuxiliary 
                  ? 'bg-blue-50 border-blue-200 text-blue-700' 
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <PenLine size={14} />
              辅助模式
            </button>
            <button
              onClick={onUndo}
              className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-gray-200 bg-white text-gray-600 text-xs hover:bg-gray-50 transition-colors"
            >
              <Undo size={14} />
              撤销
            </button>
          </div>

          <button
            onClick={onClear}
            className="w-full py-2 px-3 rounded-lg border border-red-100 bg-red-50 text-red-600 text-xs hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
          >
            <Trash2 size={14} />
            清空画布
          </button>

          <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-100 mt-2 shadow-sm">
            <span className="text-sm font-medium text-gray-700">快捷工具栏</span>
            <button 
              onClick={() => setIsShortcutEnabled(!isShortcutEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${isShortcutEnabled ? 'bg-emerald-500' : 'bg-gray-300'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isShortcutEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
