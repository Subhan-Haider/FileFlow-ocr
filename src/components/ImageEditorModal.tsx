'use client';

import React, { useState, useEffect } from 'react';
import {
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  X,
  Check,
  Image as ImageIcon,
} from 'lucide-react';
import { ConversionOptions } from '@/lib/types';

interface ImageEditorModalProps {
  file: File;
  isOpen: boolean;
  onClose: () => void;
  options: ConversionOptions;
  onOptionsChange: (opts: ConversionOptions) => void;
}

export function ImageEditorModal({
  file,
  isOpen,
  onClose,
  options,
  onOptionsChange,
}: ImageEditorModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rotate, setRotate] = useState<number>(options.imageRotate || 0);
  const [flip, setFlip] = useState<boolean>(options.imageFlip || false);
  const [flop, setFlop] = useState<boolean>(options.imageFlop || false);
  const [quality, setQuality] = useState<number>(options.imageQuality || 85);
  const [width, setWidth] = useState<string>(options.imageWidth?.toString() || '');
  const [height, setHeight] = useState<string>(options.imageHeight?.toString() || '');

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!isOpen) return null;

  const handleRotateCw = () => {
    setRotate((rotate + 90) % 360);
  };

  const handleRotateCcw = () => {
    setRotate((rotate - 90 + 360) % 360);
  };

  const handleSave = () => {
    onOptionsChange({
      ...options,
      imageRotate: rotate,
      imageFlip: flip,
      imageFlop: flop,
      imageQuality: quality,
      imageWidth: width ? parseInt(width, 10) : undefined,
      imageHeight: height ? parseInt(height, 10) : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white dark:bg-[#131D19] border border-[#E4EBE6] dark:border-[#1E2D27] rounded-cardLg shadow-elevated overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-[#F7F9F7] dark:bg-[#0E1613] border-b border-[#E4EBE6] dark:border-[#1E2D27]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-btn bg-[#EFF8F2] dark:bg-[#12241C] text-[#16865B] border border-[#B6E0C4]/60 dark:border-[#1F3129]">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#172B25] dark:text-[#F0F5F2]">
                Image Options: {file.name}
              </h2>
              <p className="text-[11px] text-[#6B7C73] dark:text-[#85998F]">
                Adjust rotation, dimensions, and compression quality before converting.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-btn text-[#6B7C73] hover:text-[#172B25] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Visual Preview */}
          <div className="flex flex-col items-center justify-center min-h-[220px] bg-[#F7F9F7] dark:bg-[#0E1613] rounded-card border border-[#E4EBE6] dark:border-[#1E2D27] p-4 overflow-hidden relative">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Preview"
                style={{
                  transform: `rotate(${rotate}deg) scaleX(${flop ? -1 : 1}) scaleY(${flip ? -1 : 1})`,
                  transition: 'transform 0.2s ease',
                  maxHeight: '200px',
                  objectFit: 'contain',
                }}
                className="rounded-btn shadow-soft select-none"
              />
            )}
            <div className="absolute bottom-2 left-2 bg-white/90 dark:bg-[#131D19]/90 px-2 py-0.5 rounded-btn text-[10px] font-mono text-[#6B7C73]">
              {rotate}° {flip ? '• Flipped V' : ''} {flop ? '• Flipped H' : ''}
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-[#172B25] dark:text-[#F0F5F2] block mb-1.5">
                Orientation
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleRotateCcw}
                  className="p-1.5 rounded-btn bg-[#F7F9F7] dark:bg-[#0E1613] border border-[#E4EBE6] dark:border-[#1E2D27] text-[#172B25] dark:text-[#F0F5F2] font-medium flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>-90°</span>
                </button>
                <button
                  type="button"
                  onClick={handleRotateCw}
                  className="p-1.5 rounded-btn bg-[#F7F9F7] dark:bg-[#0E1613] border border-[#E4EBE6] dark:border-[#1E2D27] text-[#172B25] dark:text-[#F0F5F2] font-medium flex items-center justify-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>+90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlop(!flop)}
                  className={`p-1.5 rounded-btn border font-medium flex items-center justify-center gap-1 ${
                    flop
                      ? 'bg-[#EFF8F2] dark:bg-[#12241C] border-[#B6E0C4] text-[#16865B]'
                      : 'bg-[#F7F9F7] dark:bg-[#0E1613] border-[#E4EBE6] dark:border-[#1E2D27] text-[#172B25] dark:text-[#F0F5F2]'
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip H</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlip(!flip)}
                  className={`p-1.5 rounded-btn border font-medium flex items-center justify-center gap-1 ${
                    flip
                      ? 'bg-[#EFF8F2] dark:bg-[#12241C] border-[#B6E0C4] text-[#16865B]'
                      : 'bg-[#F7F9F7] dark:bg-[#0E1613] border-[#E4EBE6] dark:border-[#1E2D27] text-[#172B25] dark:text-[#F0F5F2]'
                  }`}
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                  <span>Flip V</span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-[#172B25] dark:text-[#F0F5F2]">Quality</label>
                <span className="font-mono text-[#16865B] font-bold">{quality}%</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                step="5"
                value={quality}
                onChange={(e) => setQuality(parseInt(e.target.value, 10))}
                className="w-full accent-[#16865B]"
              />
            </div>

            <div>
              <label className="font-semibold text-[#172B25] dark:text-[#F0F5F2] block mb-1">
                Resize Dimensions (px)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Width (Auto)"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  className="p-1.5 rounded-btn bg-[#F7F9F7] dark:bg-[#0E1613] border border-[#E4EBE6] dark:border-[#1E2D27] text-[#172B25] dark:text-[#F0F5F2] focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Height (Auto)"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="p-1.5 rounded-btn bg-[#F7F9F7] dark:bg-[#0E1613] border border-[#E4EBE6] dark:border-[#1E2D27] text-[#172B25] dark:text-[#F0F5F2] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#F7F9F7] dark:bg-[#0E1613] border-t border-[#E4EBE6] dark:border-[#1E2D27] flex items-center justify-end gap-2 text-xs">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-btn border border-[#E4EBE6] text-[#6B7C73] font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 rounded-btn bg-[#16865B] hover:bg-[#106B47] text-white font-semibold shadow-soft"
          >
            Apply Options
          </button>
        </div>
      </div>
    </div>
  );
}
