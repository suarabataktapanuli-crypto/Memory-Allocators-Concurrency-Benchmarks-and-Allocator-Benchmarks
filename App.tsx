
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { HeapMap } from './components/HeapMap';
import { AllocatorType, WorkloadProfile, MetricPoint, HeapBlock, ObjectSize } from './types';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';

const GRID_SIZE = 1200;

const App: React.FC = () => {
  const [allocator, setAllocator] = useState<AllocatorType>(AllocatorType.POOL);
  const [workload, setWorkload] = useState<WorkloadProfile>(WorkloadProfile.MUTEX_CONTENTION);
  const [threads, setThreads] = useState(16);
  const [objectCount, setObjectCount] = useState(10000);
  const [objectSize, setObjectSize] = useState<ObjectSize>(ObjectSize.SMALL);
  const [iterations, setIterations] = useState(10);
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>(["[System] Ready for high-resolution timing suite..."]);
  
  const [metrics, setMetrics] = useState<MetricPoint[]>([]);
  const [heapBlocks, setHeapBlocks] = useState<HeapBlock[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [stats, setStats] = useState({ 
    ops: 0, 
    contention: 0, 
    atomicOps: 0,
    allocTime: 0 
  });
  
  const timerRef = useRef<number | null>(null);

  const addLog = (msg: string) => {
    setLogs(prev => [msg, ...prev].slice(0, 6));
  };

  useEffect(() => {
    const initial = Array.from({ length: GRID_SIZE }, (_, i) => ({
      id: i,
      type: 'free',
      recent: false,
      size: 0
    } as HeapBlock));
    setHeapBlocks(initial);
  }, []);

  const runSimulation = useCallback(() => {
    if (isRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRunning(false);
      addLog("[System] Test sequence aborted.");
      return;
    }

    setIsRunning(true);
    setCurrentTime(0);
    setMetrics([]);
    addLog(`[Init] Allocated ${objectCount.toLocaleString()} objects, size ${objectSize}.`);
    addLog(`[Warmup] Commencing ${iterations} averaged iterations...`);

    timerRef.current = window.setInterval(() => {
      setCurrentTime(prev => {
        const nextTime = prev + 0.1;
        
        // Benchmarking Factors
        const isStack = allocator === AllocatorType.STACK;
        const isPool = allocator === AllocatorType.POOL;
        
        // Statistical jitter reduced by iterations (averaging simulation)
        const jitterReduction = Math.sqrt(iterations);
        const randomFactor = () => (Math.random() - 0.5) / jitterReduction;
        
        const sizePenalty = objectSize === ObjectSize.SMALL ? 1.0 : objectSize === ObjectSize.MEDIUM ? 1.8 : 4.5;
        const countPenalty = 1 + (objectCount / 200000);
        
        const baseOps = (isPool ? 1200000 : isStack ? 1800000 : 600000) / (sizePenalty * countPenalty);
        const threadImpact = threads > 8 ? (threads / 3.5) : 1;
        const contentionVal = workload === WorkloadProfile.MUTEX_CONTENTION 
          ? (Math.random() * threads * 4) / jitterReduction 
          : Math.random() * 1.5;
        
        setStats({
          ops: Math.floor((baseOps / threadImpact) * (1 + randomFactor())),
          contention: contentionVal,
          atomicOps: workload === WorkloadProfile.ATOMIC_OPS ? 2500000 + (Math.random() * 500000) : 0,
          allocTime: (isPool ? 8 : isStack ? 3 : 45) * sizePenalty // nanoseconds
        });

        setMetrics(m => {
          const newPoint = {
            time: nextTime,
            val1: isPool ? 85 + (15 * randomFactor()) : 30 + (70 * randomFactor()),
            val2: contentionVal
          };
          return [...m, newPoint].slice(-30);
        });

        // Heap Visualization
        setHeapBlocks(prevBlocks => {
          const blocksToFill = objectSize === ObjectSize.SMALL ? 1 : objectSize === ObjectSize.MEDIUM ? 3 : 12;
          
          if (isStack) {
            const progress = (nextTime * 50) % (GRID_SIZE / blocksToFill);
            const fillLimit = Math.floor(progress * blocksToFill);
            return prevBlocks.map((b, i) => ({
              ...b,
              type: i < fillLimit ? 'used' : 'free',
              recent: i >= fillLimit - blocksToFill && i < fillLimit
            }));
          } else if (isPool) {
            return prevBlocks.map(b => ({
              ...b,
              type: Math.random() > 0.3 ? 'pool_chunk' : 'free',
              recent: Math.random() > 0.97
            }));
          } else {
            return prevBlocks.map(b => {
              if (Math.random() > 0.94) return { ...b, type: Math.random() > 0.7 ? 'used' : 'free', recent: true };
              return { ...b, recent: false };
            });
          }
        });

        if (Math.floor(nextTime * 10) % 25 === 0) {
           const currentIter = Math.min(iterations, Math.floor(nextTime * 2) + 1);
           addLog(`[Iter ${currentIter}/${iterations}] Avg Latency: ${((isPool?8:isStack?3:45)*sizePenalty).toFixed(1)}ns`);
        }

        return nextTime;
      });
    }, 100);
  }, [isRunning, allocator, threads, workload, objectCount, objectSize, iterations]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0a0c10] text-slate-200">
      <Sidebar 
        allocator={allocator} setAllocator={setAllocator}
        workload={workload} setWorkload={setWorkload}
        threads={threads} setThreads={setThreads}
        objectCount={objectCount} setObjectCount={setObjectCount}
        objectSize={objectSize} setObjectSize={setObjectSize}
        iterations={iterations} setIterations={setIterations}
        isRunning={isRunning} onRun={runSimulation}
      />

      <main className="flex-1 p-6 flex flex-col gap-6 overflow-hidden">
        <header className="flex justify-between items-end border-b border-slate-800 pb-2">
          <div className="flex flex-col">
            <h1 className="text-2xl font-bold tracking-tighter flex items-center gap-2">
              <span className="text-green-500 font-mono">MEMORY ENGINE:</span>
              <span className="font-light">Allocator & Concurrency Visualizer</span>
            </h1>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mt-1">
              Author: <span className="text-blue-400">Bambang H</span> | Profile: {workload} | {objectSize}
            </span>
          </div>
          <div className="flex gap-4 mb-1">
             <div className="text-right">
                <div className="text-[10px] text-slate-500 font-mono uppercase">μ-Timing (TSC)</div>
                <div className="text-lg font-bold text-blue-400 font-mono tracking-tighter">{stats.allocTime.toFixed(1)}ns</div>
             </div>
             <div className="text-right border-l border-slate-800 pl-4">
                <div className="text-[10px] text-slate-500 font-mono uppercase">Ops / Second</div>
                <div className="text-lg font-bold text-green-400 font-mono tracking-tighter">{(stats.ops / 1000).toFixed(1)}k</div>
             </div>
          </div>
        </header>

        <div className="flex-1 flex gap-6 min-h-0">
          <section className="flex-[3] flex flex-col cyber-panel rounded-xl overflow-hidden p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-slate-600'}`}></span>
                {allocator} Layout (Live Heap)
              </h2>
              <div className="flex gap-4 text-[10px] font-mono text-slate-400">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-green-500/80 rounded-sm"></div> USED</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-blue-500/40 rounded-sm"></div> ARENA</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-slate-700/50 rounded-sm"></div> FREE</div>
              </div>
            </div>

            <div className="flex-1 min-h-0 bg-black/40 rounded border border-slate-800 p-1">
              <div className="grid grid-cols-40 gap-px h-full overflow-hidden">
                {heapBlocks.map((block) => (
                  <div
                    key={block.id}
                    className={`
                      w-full aspect-square transition-all duration-300
                      ${block.type === 'used' ? 'bg-green-500 shadow-[inset_0_0_4px_rgba(0,0,0,0.5)]' : 
                        block.type === 'pool_chunk' ? 'bg-blue-500/30 border border-blue-500/10' : 
                        'bg-slate-800/20'}
                      ${block.recent ? 'ring-2 ring-yellow-400 z-10 scale-125 shadow-[0_0_10px_rgba(250,204,21,0.4)]' : ''}
                    `}
                  />
                ))}
              </div>
            </div>

            <div className="mt-4 bg-black/60 p-3 rounded font-mono text-[10px] border border-slate-800/80">
               <div className="text-slate-600 mb-2 border-b border-slate-900 pb-1 flex justify-between uppercase">
                 <span>Execution Log</span>
                 <span className="text-blue-500/50">Precise Timer Enabled ({iterations}x)</span>
               </div>
               <div className="space-y-0.5">
                 {logs.map((log, i) => (
                   <div key={i} className={`${i === 0 ? 'text-green-400' : 'text-slate-500'}`}>
                      {log}
                   </div>
                 ))}
               </div>
            </div>
          </section>

          <aside className="flex-[1] flex flex-col gap-6">
            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/2">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Kernel Contention</h3>
               <div className="flex-1">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={metrics}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                     <Line type="monotone" dataKey="val2" stroke="#ef4444" strokeWidth={2} dot={false} isAnimationActive={false} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
               <div className="mt-2 text-[10px] font-mono flex justify-between items-center">
                  <span className="text-red-400/80 uppercase">Mutex Wait</span>
                  <span className="text-red-400 font-bold">{stats.contention.toFixed(2)}ms</span>
               </div>
            </div>

            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Atomic Safety</h3>
              <div className="flex-1 flex flex-col justify-center space-y-4">
                 <div>
                   <div className="flex justify-between items-end mb-1">
                     <span className="text-[10px] text-slate-500 uppercase">Atomic Ops</span>
                     <span className="text-xs text-blue-400 font-mono">{(stats.atomicOps / 1000000).toFixed(2)}M/s</span>
                   </div>
                   <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${Math.min(100, stats.atomicOps / 35000)}%` }}></div>
                   </div>
                 </div>
                 
                 <div>
                   <div className="flex justify-between items-end mb-1">
                     <span className="text-[10px] text-slate-500 uppercase">Thread Drift</span>
                     <span className="text-xs text-orange-400 font-mono">{workload === WorkloadProfile.MUTEX_CONTENTION ? 'UNSTABLE' : 'MINIMAL'}</span>
                   </div>
                   <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-orange-500 transition-all duration-300" style={{ width: `${workload === WorkloadProfile.MUTEX_CONTENTION ? 75 : 8}%` }}></div>
                   </div>
                 </div>
              </div>
            </div>
          </aside>
        </div>

        <footer className="grid grid-cols-4 gap-6 font-mono text-[10px] py-2 border-t border-slate-800">
           <div className="flex flex-col gap-1">
             <span className="text-slate-500 uppercase">Concurrency</span>
             <span className="text-blue-400">Lock-Free / std::atomic</span>
           </div>
           <div className="flex flex-col gap-1 border-l border-slate-900 pl-4">
             <span className="text-slate-500 uppercase">Memory Footprint</span>
             <span className="text-yellow-400 uppercase">~{(objectCount * (objectSize === ObjectSize.SMALL ? 32 : objectSize === ObjectSize.MEDIUM ? 256 : 4096) / 1024 / 1024).toFixed(1)} MB</span>
           </div>
           <div className="flex flex-col gap-1 border-l border-slate-900 pl-4">
             <span className="text-slate-500 uppercase">Cache State</span>
             <span className={allocator === AllocatorType.STACK ? "text-green-500 uppercase" : "text-yellow-500 uppercase"}>
                {allocator === AllocatorType.STACK ? "WARM (L1)" : "COLD (L3/RAM)"}
             </span>
           </div>
           <div className="flex flex-col gap-1 items-end">
             <span className="text-slate-500 uppercase">ISA Extensions</span>
             <span className="text-slate-300">AVX-512 / BMI2</span>
           </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
