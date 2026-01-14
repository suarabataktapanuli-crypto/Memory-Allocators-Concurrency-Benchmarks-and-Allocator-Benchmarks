
import React from 'react';
import { AllocatorType, WorkloadProfile, ObjectSize, Alignment } from '../types';

interface SidebarProps {
  allocator: AllocatorType;
  setAllocator: (a: AllocatorType) => void;
  workload: WorkloadProfile;
  setWorkload: (w: WorkloadProfile) => void;
  threads: number;
  setThreads: (t: number) => void;
  objectCount: number;
  setObjectCount: (c: number) => void;
  objectSize: ObjectSize;
  setObjectSize: (s: ObjectSize) => void;
  alignment: Alignment;
  setAlignment: (a: Alignment) => void;
  iterations: number;
  setIterations: (i: number) => void;
  isRunning: boolean;
  onRun: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  allocator, setAllocator, workload, setWorkload, threads, setThreads,
  objectCount, setObjectCount, objectSize, setObjectSize,
  alignment, setAlignment,
  iterations, setIterations, isRunning, onRun
}) => {
  return (
    <div className="w-80 cyber-panel p-6 flex flex-col gap-6 border-r border-slate-800 overflow-y-auto">
      <div>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Memory Allocators</h3>
        <div className="space-y-1.5">
          {Object.values(AllocatorType).map((val) => (
            <button
              key={val}
              onClick={() => !isRunning && setAllocator(val)}
              className={`w-full text-left px-3 py-1.5 rounded border font-mono text-[10px] transition-all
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
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Concurrency Bench</h3>
        <div className="space-y-1.5">
          {Object.values(WorkloadProfile).map((w) => (
            <button
              key={w}
              onClick={() => !isRunning && setWorkload(w)}
              className={`w-full text-left px-3 py-1.5 rounded text-[10px] font-mono border transition-all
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

      <div className="space-y-4 pt-2 border-t border-slate-800/50">
        <div>
          <label className="text-[10px] text-slate-500 block mb-2 font-mono flex justify-between uppercase">
            Object Size
          </label>
          <select 
            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-[10px] font-mono outline-none focus:border-blue-500 text-slate-300"
            value={objectSize}
            onChange={(e) => setObjectSize(e.target.value as ObjectSize)}
            disabled={isRunning}
          >
            {Object.values(ObjectSize).map(size => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 block mb-2 font-mono flex justify-between uppercase">
            Alignment
          </label>
          <select 
            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-[10px] font-mono outline-none focus:border-blue-500 text-slate-300"
            value={alignment}
            onChange={(e) => setAlignment(e.target.value as Alignment)}
            disabled={isRunning}
          >
            {Object.values(Alignment).map(a => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 block mb-2 font-mono flex justify-between uppercase">
            Object Count <span>{objectCount.toLocaleString()}</span>
          </label>
          <input 
            type="range" min="100" max="100000" step="100" value={objectCount} 
            onChange={(e) => setObjectCount(parseInt(e.target.value))}
            disabled={isRunning}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-500 block mb-2 font-mono flex justify-between uppercase">
            Benchmark Runs <span>{iterations} Iterations</span>
          </label>
          <input 
            type="range" min="1" max="100" value={iterations} 
            onChange={(e) => setIterations(parseInt(e.target.value))}
            disabled={isRunning}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-yellow-500/80"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-500 block mb-2 font-mono flex justify-between uppercase">
            Threads <span>{threads} Cores</span>
          </label>
          <input 
            type="range" min="1" max="64" value={threads} 
            onChange={(e) => setThreads(parseInt(e.target.value))}
            disabled={isRunning}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-slate-800">
        <button
          onClick={onRun}
          className={`w-full py-3 rounded font-bold uppercase tracking-tighter text-base transition-all
            ${isRunning 
              ? 'bg-red-600/20 border border-red-500/50 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]' 
              : 'bg-green-600/20 border border-green-500/50 text-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)] hover:bg-green-600/30'
            }`}
        >
          {isRunning ? 'Stop Benchmark' : 'Run Suite'}
        </button>
      </div>
    </div>
  );
};
