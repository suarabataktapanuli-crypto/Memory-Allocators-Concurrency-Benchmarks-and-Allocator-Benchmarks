
import React, { useMemo } from 'react';
import { HeapBlock } from '../types';

interface HeapMapProps {
  blocks: HeapBlock[];
}

export const HeapMap: React.FC<HeapMapProps> = ({ blocks }) => {
  return (
    <div className="grid grid-cols-40 gap-0.5 h-full overflow-hidden bg-slate-900/50 p-2 rounded border border-slate-800">
      {blocks.map((block) => (
        <div
          key={block.id}
          className={`
            w-full aspect-square rounded-[1px] transition-all duration-300
            ${block.type === 'used' ? 'bg-green-500/80 shadow-[inset_0_0_2px_rgba(0,0,0,0.5)]' : 
              block.type === 'metadata' ? 'bg-red-500/80' : 'bg-slate-700/50'}
            ${block.recent ? 'ring-1 ring-yellow-400 scale-110 z-10' : ''}
          `}
          title={`Size: ${block.size}KB | Type: ${block.type}`}
        />
      ))}
    </div>
  );
};
