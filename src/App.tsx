/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import GeometryCanvas from './components/GeometryCanvas';
import Toolbar from './components/Toolbar';
import TopBar from './components/TopBar';
import { engine } from './lib/engine';

type ToolType = 'SELECT' | 'POINT' | 'SEGMENT' | 'LINE' | 'RAY' | 'CIRCLE' | 'CIRCLE_RADIUS' | 'COMPASS' | 'MIDPOINT' | 'PERPENDICULAR' | 'PARALLEL' | 'INTERSECT' | 'POLYGON' | 'ANGLE' | 'REFLECTION' | 'DELETE' | 'BOX_SELECT' | 'FUNCTION' | 'SLIDER' | 'TOGGLE_LABEL' | 'TOGGLE_VISIBLE' | 'CHANGE_ID' | 'TEXT' | 'SEGMENT_LENGTH' | 'POLYLINE';

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolType>('SELECT');
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDrawingAuxiliary, setIsDrawingAuxiliary] = useState(false);
  const [selectedColor, setSelectedColor] = useState('#2563eb');
  const [statusText, setStatusText] = useState('');
  const [renderTrigger, setRenderTrigger] = useState(0);
  const [isFunctionModalOpen, setIsFunctionModalOpen] = useState(false);

  const forceRender = useCallback(() => {
    setRenderTrigger(prev => prev + 1);
  }, []);

  const handleClear = () => {
    engine.clear();
    setSelectedIds([]);
    forceRender();
  };

  const handleUndo = useCallback(() => {
    engine.undo();
    setSelectedIds([]);
    forceRender();
  }, [forceRender]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-gray-50 font-sans">
      <TopBar forceRender={forceRender} />
      <div className="flex flex-1 overflow-hidden relative">
        <Toolbar 
          activeTool={activeTool} 
          setActiveTool={setActiveTool}
          showGrid={showGrid}
          setShowGrid={setShowGrid}
          showAxes={showAxes}
          setShowAxes={setShowAxes}
          onClear={handleClear}
          onUndo={handleUndo}
          isDrawingAuxiliary={isDrawingAuxiliary}
          setIsDrawingAuxiliary={setIsDrawingAuxiliary}
          selectedColor={selectedColor}
          setSelectedColor={setSelectedColor}
          forceRender={forceRender}
          onAddFunction={() => setIsFunctionModalOpen(true)}
        />
        
        <div className="flex-1 relative">
          <GeometryCanvas 
            tool={activeTool}
            onSelectionChange={setSelectedIds}
            showGrid={showGrid}
            setShowGrid={setShowGrid}
            showAxes={showAxes}
            setShowAxes={setShowAxes}
            isDrawingAuxiliary={isDrawingAuxiliary}
            selectedColor={selectedColor}
            renderTrigger={renderTrigger}
            forceRender={forceRender}
            onStatusChange={setStatusText}
            isFunctionModalOpen={isFunctionModalOpen}
            setIsFunctionModalOpen={setIsFunctionModalOpen}
          />
        
        {/* Top bar with instructions */}
        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-4 py-2 rounded-lg shadow-sm border border-gray-200 pointer-events-none min-w-[300px]">
          <p className="text-sm font-medium text-blue-700 mb-1">
            {activeTool === 'SELECT' && '选择工具'}
            {activeTool === 'POINT' && '描点工具'}
            {activeTool === 'SEGMENT' && '线段工具'}
            {activeTool === 'LINE' && '直线工具'}
            {activeTool === 'CIRCLE' && '画圆工具'}
            {activeTool === 'CIRCLE_RADIUS' && '固定半径圆工具'}
            {activeTool === 'COMPASS' && '圆规工具'}
            {activeTool === 'MIDPOINT' && '中点工具'}
            {activeTool === 'PERPENDICULAR' && '垂线工具'}
            {activeTool === 'PARALLEL' && '平行线工具'}
            {activeTool === 'INTERSECT' && '交点工具'}
            {activeTool === 'POLYGON' && '多边形工具'}
            {activeTool === 'ANGLE' && '角度测量工具'}
            {activeTool === 'ANGLE_FIXED' && '精准画角工具'}
            {activeTool === 'REFLECTION' && '对称点工具'}
            {activeTool === 'DELETE' && '删除工具'}
            {activeTool === 'FUNCTION' && '函数工具'}
            {activeTool === 'SLIDER' && '滑动条工具'}
          </p>
          <p className="text-sm text-gray-700">
            {activeTool === 'FUNCTION' ? '点击画布添加函数' : activeTool === 'SLIDER' ? '点击画布添加滑动条' : (statusText || '拖动点改变图形，双击点修改名字，按住 Ctrl 多选')}
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
