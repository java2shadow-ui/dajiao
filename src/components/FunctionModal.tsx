import React, { useState, useEffect } from 'react';
import { X, Info } from 'lucide-react';
import * as math from 'mathjs';

interface FunctionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: {
    expression: string;
    form: 'y=f(x)' | 'x=f(y)' | 'parametric';
    range: [number, number];
    parametricExpr?: { x: string; y: string };
  }) => void;
  initialData?: {
    expression: string;
    form: 'y=f(x)' | 'x=f(y)' | 'parametric';
    range: [number, number];
    parametricExpr?: { x: string; y: string };
  };
}

export default function FunctionModal({ isOpen, onClose, onConfirm, initialData }: FunctionModalProps) {
  const [expression, setExpression] = useState(initialData?.expression || 'x^2');
  const [preview, setPreview] = useState('');

  const normalizeExpression = (expr: string) => {
    let normalized = expr.trim();
    // 移除 y= 或 f(x)= 前缀
    normalized = normalized.replace(/^(y|f\(x\))\s*=\s*/i, '');
    // 替换上标字符
    normalized = normalized.replace(/²/g, '^2').replace(/³/g, '^3');
    // 替换乘号
    normalized = normalized.replace(/·/g, '*').replace(/×/g, '*');
    return normalized;
  };

  const formatExpression = (expr: string) => {
    return expr
      .replace(/\^2/g, '²')
      .replace(/\^3/g, '³')
      .replace(/\*/g, '·')
      .replace(/sqrt\((.*?)\)/g, '√($1)')
      .replace(/pi/g, 'π');
  };

  const [isValid, setIsValid] = useState(true);

  useEffect(() => {
    try {
      const normalized = normalizeExpression(expression);
      if (!normalized) {
        setPreview('请输入函数表达式');
        setIsValid(false);
        return;
      }
      // Try to parse it to check validity
      math.parse(normalized);
      setPreview(`y = ${formatExpression(normalized)}`);
      setIsValid(true);
    } catch (e) {
      setPreview('表达式无效 (请检查语法)');
      setIsValid(false);
    }
  }, [expression]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-800">绘制函数</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">输入函数表达式 y = f(x)</label>
              <input
                type="text"
                value={expression}
                onChange={(e) => setExpression(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono"
                placeholder="例如: x^2 + 2x + 1"
                autoFocus
              />
            </div>
          </div>

          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
            <div className="flex items-center gap-2 mb-1">
              <Info size={14} className="text-blue-500" />
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">实时预览</span>
            </div>
            <p className="text-lg font-serif italic text-blue-900">{preview}</p>
          </div>
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
          >
            取消
          </button>
          <button
            onClick={() => onConfirm({
              expression: normalizeExpression(expression),
              form: 'y=f(x)',
              range: [-10, 10] // Default range
            })}
            disabled={!isValid}
            className={`flex-1 py-2.5 text-sm font-medium text-white rounded-xl shadow-lg transition-all active:scale-95 ${
              isValid 
                ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' 
                : 'bg-gray-400 cursor-not-allowed shadow-none'
            }`}
          >
            确认绘制
          </button>
        </div>
      </div>
    </div>
  );
}
