
import React, { useMemo } from 'react';
import { HeapBlock } from '../types';

interface HeapMapProps {
  blocks: HeapBlock[];
}

export const HeapMap: React.FC<HeapMapProps> = ({ blocks }) => {
  // We limit the visible blocks to a reasonable number to prevent DOM bloat,
  // while still reflecting the scale of the allocation.
  const displayBlocks = useMemo(() => {
    if (blocks.length <= 2000) return blocks;
    // If count is huge, we sample to maintain performance
    const step = Math.ceil(blocks.length / 2000);
    return blocks.filter((_, i) => i % step === 0).slice(0, 2000);
  }, [blocks]);

  // Dynamically calculate columns based on block count to keep them square-ish
  const columns = useMemo(() => {
    const count = displayBlocks.length;
    if (count <= 100) return 10;
    if (count <= 400) return 20;
    if (count <= 900) return 30;
    return 40;
  }, [displayBlocks.length]);

  return (
    <div 
      className="grid gap-px h-full w-full overflow-hidden bg-slate-900/50 p-2 rounded border border-slate-800"
      style={{ 
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridAutoRows: 'min-content'
      }}
    >
      {displayBlocks.map((block) => (
        <div
          key={block.id}
          className={`
            w-full aspect-square rounded-[1px] transition-all duration-300
            ${block.type === 'used' ? 'bg-green-500/80 shadow-[inset_0_0_2px_rgba(0,0,0,0.5)]' : 
              block.type === 'pool_chunk' ? 'bg-blue-500/40 border border-blue-500/10' : 
              block.type === 'metadata' ? 'bg-red-500/80' : 'bg-slate-700/30'}
            ${block.recent ? 'ring-1 ring-yellow-400 scale-125 z-10 shadow-lg' : ''}
          `}
          title={`Type: ${block.type}`}
        />
      ))}
    </div>
  );
};
