import React, { useState, useEffect } from 'react';
import { engine } from '../lib/engine';
import { createHandInHand, createDrinkingHorse, createDrinkingHorse2, createMidsegment, createRightTriangleAltitude } from '../lib/templates';
import { Play, Pause, SkipBack, SkipForward, Eye, EyeOff } from 'lucide-react';

export default function TopBar({ forceRender }: { forceRender: () => void }) {
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (isPlaying) {
      const interval = setInterval(() => {
        if (engine.currentStep < engine.maxStep) {
          engine.currentStep++;
          forceRender();
        } else {
          setIsPlaying(false);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isPlaying, forceRender]); // We don't want to re-trigger the effect on every step change, just let the interval read the latest engine.currentStep

  return (
    <div className="h-14 bg-white border-b border-gray-200 flex items-center px-4 justify-between shadow-sm z-20 relative">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-bold text-blue-600 mr-4">大角几何</h1>
        
        <div className="flex items-center gap-2 border-r pr-4">
          <span className="text-sm text-gray-500">模型:</span>
          <button onClick={() => { createHandInHand(); forceRender(); }} className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md">手拉手</button>
          <button onClick={() => { createDrinkingHorse(); forceRender(); }} className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md">将军饮马</button>
          <button onClick={() => { createDrinkingHorse2(); forceRender(); }} className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md">将军饮马2</button>
          <button onClick={() => { createMidsegment(); forceRender(); }} className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md">中位线</button>
          <button onClick={() => { createRightTriangleAltitude(); forceRender(); }} className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md">直角三角形高</button>
        </div>

        <div className="flex items-center gap-2 border-r pr-4">
          <span className="text-sm text-gray-500">步骤:</span>
          <button onClick={() => { engine.currentStep = 0; forceRender(); }} className="p-1.5 hover:bg-gray-100 rounded-md"><SkipBack size={16} /></button>
          <button onClick={() => { engine.currentStep = Math.max(0, engine.currentStep - 1); forceRender(); }} className="p-1.5 hover:bg-gray-100 rounded-md">上一步</button>
          
          <button onClick={() => {
            if (engine.currentStep === engine.maxStep) engine.currentStep = 0;
            setIsPlaying(!isPlaying);
          }} className="p-1.5 hover:bg-gray-100 rounded-md text-blue-600">
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>

          <span className="text-sm font-mono w-12 text-center">{engine.currentStep} / {engine.maxStep}</span>
          <button onClick={() => { engine.currentStep = Math.min(engine.maxStep, engine.currentStep + 1); forceRender(); }} className="p-1.5 hover:bg-gray-100 rounded-md">下一步</button>
          <button onClick={() => { engine.currentStep = engine.maxStep; forceRender(); }} className="p-1.5 hover:bg-gray-100 rounded-md"><SkipForward size={16} /></button>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => { engine.examMode = !engine.examMode; forceRender(); }} 
            className={`flex items-center gap-1 px-3 py-1.5 text-sm rounded-md ${engine.examMode ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 hover:bg-gray-200'}`}
          >
            {engine.examMode ? <EyeOff size={16} /> : <Eye size={16} />}
            试题模式
          </button>
        </div>
      </div>
    </div>
  );
}
