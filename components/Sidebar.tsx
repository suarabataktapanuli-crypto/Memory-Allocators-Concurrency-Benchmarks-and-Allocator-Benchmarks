
import React from 'react';
import { AllocatorType, WorkloadProfile } from '../types';

interface SidebarProps {
  allocator: AllocatorType;
  setAllocator: (a: AllocatorType) => void;
  workload: WorkloadProfile;
  setWorkload: (w: WorkloadProfile) => void;
  threads: number;
  setThreads: (t: number) => void;
  isRunning: boolean;
  onRun: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  allocator, setAllocator, workload, setWorkload, threads, setThreads, isRunning, onRun
}) => {
  return (
    <div className="w-80 cyber-panel p-6 flex flex-col gap-8 border-r border-slate-800">
      <div>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Memory Allocators</h3>
        <div className="space-y-2">
          {Object.values(AllocatorType).map((val) => (
            <button
              key={val}
              onClick={() => !isRunning && setAllocator(val)}
              className={`w-full text-left px-4 py-2 rounded border font-mono text-[11px] transition-all
                ${allocator === val 
                  ? 'border-blue-500/50 bg-blue-500/10 text-blue-400' 
                  : 'border-slate-800 bg-slate-800/30 text-slate-500 hover:bg-slate-800'
                } ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {val}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Concurrency Bench</h3>
        <div className="flex flex-col gap-2">
          {Object.values(WorkloadProfile).map((w) => (
            <button
              key={w}
              onClick={() => !isRunning && setWorkload(w)}
              className={`px-4 py-2 rounded text-[11px] font-mono border transition-all text-left
                ${workload === w 
                  ? 'border-orange-500/50 bg-orange-500/10 text-orange-400' 
                  : 'border-slate-800 bg-slate-800/30 text-slate-500 hover:text-slate-300'
                } ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs text-slate-500 block mb-2 font-mono flex justify-between">
          THREAD COUNT <span>{threads} Cores</span>
        </label>
        <input 
          type="range" min="1" max="64" value={threads} 
          onChange={(e) => setThreads(parseInt(e.target.value))}
          disabled={isRunning}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
      </div>

      <div className="mt-auto pt-6 border-t border-slate-800">
        <button
          onClick={onRun}
          className={`w-full py-4 rounded font-bold uppercase tracking-tighter text-lg transition-all
            ${isRunning 
              ? 'bg-red-600/20 border border-red-500/50 text-red-500' 
              : 'bg-green-600/20 border border-green-500/50 text-green-500'
            }`}
        >
          {isRunning ? 'Abort' : 'Execute Test'}
        </button>
      </div>
    </div>
  );
};
