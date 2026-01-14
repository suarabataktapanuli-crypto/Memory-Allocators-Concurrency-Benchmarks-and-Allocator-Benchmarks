
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { HeapMap } from './components/HeapMap';
import { AllocatorType, WorkloadProfile, MetricPoint, HeapBlock, ObjectSize, Alignment } from './types';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const App: React.FC = () => {
  const [allocator, setAllocator] = useState<AllocatorType>(AllocatorType.POOL);
  const [workload, setWorkload] = useState<WorkloadProfile>(WorkloadProfile.MUTEX_CONTENTION);
  const [threads, setThreads] = useState(16);
  const [objectCount, setObjectCount] = useState(5000);
  const [objectSize, setObjectSize] = useState<ObjectSize>(ObjectSize.SMALL);
  const [alignment, setAlignment] = useState<Alignment>(Alignment.BYTE_16);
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
    allocTime: 0,
    totalAllocations: 0,
    freeListSize: 0,
    peakUsage: 0,
    fragmentation: 0
  });
  
  const timerRef = useRef<number | null>(null);

  const addLog = (msg: string) => {
    setLogs(prev => [msg, ...prev].slice(0, 6));
  };

  useEffect(() => {
    const visualCount = Math.min(objectCount, 2000);
    const initial = Array.from({ length: visualCount }, (_, i) => ({
      id: i,
      type: 'free',
      recent: false,
      size: 0
    } as HeapBlock));
    setHeapBlocks(initial);
  }, [objectCount, objectSize]);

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
    addLog(`[Config] Alignment: ${alignment}.`);
    addLog(`[Warmup] Commencing ${iterations} averaged iterations...`);

    timerRef.current = window.setInterval(() => {
      setCurrentTime(prev => {
        const nextTime = prev + 0.1;
        const isStack = allocator === AllocatorType.STACK;
        const isPool = allocator === AllocatorType.POOL;
        const isStandard = allocator === AllocatorType.STANDARD;
        
        const jitterReduction = Math.sqrt(iterations);
        const randomFactor = () => (Math.random() - 0.5) / jitterReduction;
        
        const sizePenalty = objectSize === ObjectSize.SMALL ? 1.0 : objectSize === ObjectSize.MEDIUM ? 1.8 : 4.5;
        const countPenalty = 1 + (objectCount / 200000);
        
        // Alignment penalty simulation (Higher alignment might slightly increase overhead or fragmentation)
        const alignmentFactor = alignment === Alignment.BYTE_8 ? 1.0 : alignment === Alignment.BYTE_16 ? 1.05 : 1.15;
        
        const baseOps = (isPool ? 1200000 : isStack ? 1800000 : 600000) / (sizePenalty * countPenalty * alignmentFactor);
        const threadImpact = threads > 8 ? (threads / 3.5) : 1;
        const contentionVal = workload === WorkloadProfile.MUTEX_CONTENTION 
          ? (Math.random() * threads * 4) / jitterReduction 
          : Math.random() * 1.5;
        
        const currentOps = Math.floor((baseOps / threadImpact) * (1 + randomFactor()));
        
        setStats(prevStats => ({
          ops: currentOps,
          contention: contentionVal,
          atomicOps: workload === WorkloadProfile.ATOMIC_OPS ? 2500000 + (Math.random() * 500000) : 0,
          allocTime: (isPool ? 8 : isStack ? 3 : 45) * sizePenalty * alignmentFactor,
          totalAllocations: prevStats.totalAllocations + Math.floor(currentOps / 10),
          freeListSize: isPool ? Math.max(0, objectCount - Math.floor(objectCount * 0.7 + randomFactor() * 100)) : 0,
          peakUsage: isStack ? Math.max(prevStats.peakUsage, objectCount * 0.9) : 0,
          fragmentation: isStandard ? (12 + (alignment === Alignment.BYTE_32 ? 10 : 0) + Math.random() * 8) : isPool ? 2 : 0
        }));

        setMetrics(m => {
          const newPoint = {
            time: nextTime,
            val1: isPool ? 85 + (15 * randomFactor()) : 30 + (70 * randomFactor()),
            val2: contentionVal
          };
          return [...m, newPoint].slice(-30);
        });

        setHeapBlocks(prevBlocks => {
          const blocksToFill = objectSize === ObjectSize.SMALL ? 1 : objectSize === ObjectSize.MEDIUM ? 2 : 4;
          if (isStack) {
            const progress = (nextTime * 30) % (prevBlocks.length / blocksToFill);
            const fillLimit = Math.floor(progress * blocksToFill);
            return prevBlocks.map((b, i) => ({
              ...b,
              type: i < fillLimit ? 'used' : 'free',
              recent: i >= fillLimit - blocksToFill && i < fillLimit
            }));
          } else if (isPool) {
            return prevBlocks.map(b => ({
              ...b,
              type: Math.random() > 0.4 ? 'pool_chunk' : 'free',
              recent: Math.random() > 0.98
            }));
          } else {
            return prevBlocks.map(b => {
              if (Math.random() > 0.96) return { ...b, type: Math.random() > 0.7 ? 'used' : 'free', recent: true };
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
  }, [isRunning, allocator, threads, workload, objectCount, objectSize, alignment, iterations]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0a0c10] text-slate-200">
      <Sidebar 
        allocator={allocator} setAllocator={setAllocator}
        workload={workload} setWorkload={setWorkload}
        threads={threads} setThreads={setThreads}
        objectCount={objectCount} setObjectCount={setObjectCount}
        objectSize={objectSize} setObjectSize={setObjectSize}
        alignment={alignment} setAlignment={setAlignment}
        iterations={iterations} setIterations={setIterations}
        isRunning={isRunning} onRun={runSimulation}
      />

      <main className="flex-1 p-6 flex flex-col gap-6 overflow-hidden">
        <header className="flex justify-between items-end border-b border-slate-800 pb-2">
          <div className="flex flex-col">
            <h1 className="text-2xl font-bold tracking-tighter flex items-center gap-2 uppercase">
              <span className="text-green-500 font-mono">Memory Engine:</span>
              <span className="font-light">Bambang H</span>
            </h1>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mt-1">
              ALLOCATOR: <span className="text-blue-400">{allocator}</span> | WORKLOAD: {workload}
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
                Virtual Heap Map ({heapBlocks.length} Blocks)
              </h2>
              <div className="flex gap-4 text-[10px] font-mono text-slate-400">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-green-500/80 rounded-sm"></div> USED</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-blue-500/40 rounded-sm"></div> ARENA</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-slate-700/50 rounded-sm"></div> FREE</div>
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <HeapMap blocks={heapBlocks} />
            </div>

            <div className="mt-4 bg-black/60 p-3 rounded font-mono text-[10px] border border-slate-800/80">
               <div className="text-slate-600 mb-2 border-b border-slate-900 pb-1 flex justify-between uppercase">
                 <span>Execution Log</span>
                 <span className="text-blue-500/50">Precise Timer Enabled ({iterations}x)</span>
               </div>
               <div className="space-y-0.5 h-20 overflow-hidden">
                 {logs.map((log, i) => (
                   <div key={i} className={`${i === 0 ? 'text-green-400' : 'text-slate-500'}`}>
                      {log}
                   </div>
                 ))}
               </div>
            </div>
          </section>

          <aside className="flex-[1] flex flex-col gap-6">
            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/3">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Kernel Contention</h3>
               <div className="flex-1 min-h-0">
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

            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Detailed Allocator Metrics</h3>
              <div className="flex-1 flex flex-col justify-between font-mono text-[11px]">
                 <div className="flex justify-between border-b border-slate-800/50 pb-1">
                   <span className="text-slate-500 uppercase">Total Allocs</span>
                   <span className="text-blue-400">{stats.totalAllocations.toLocaleString()}</span>
                 </div>
                 {allocator === AllocatorType.POOL && (
                   <div className="flex justify-between border-b border-slate-800/50 pb-1">
                     <span className="text-slate-500 uppercase">Free List</span>
                     <span className="text-green-400">{stats.freeListSize.toLocaleString()}</span>
                   </div>
                 )}
                 {allocator === AllocatorType.STACK && (
                   <div className="flex justify-between border-b border-slate-800/50 pb-1">
                     <span className="text-slate-500 uppercase">Peak Usage</span>
                     <span className="text-yellow-400">{stats.peakUsage.toLocaleString()} obj</span>
                   </div>
                 )}
                 {allocator === AllocatorType.STANDARD && (
                   <div className="flex justify-between border-b border-slate-800/50 pb-1">
                     <span className="text-slate-500 uppercase">Fragmentation</span>
                     <span className="text-red-400">{stats.fragmentation.toFixed(1)}%</span>
                   </div>
                 )}
                 <div className="flex justify-between border-b border-slate-800/50 pb-1">
                    <span className="text-slate-500 uppercase">Safety Mode</span>
                    <span className="text-slate-300">Thread-Safe</span>
                 </div>
                 <div className="flex justify-between">
                    <span className="text-slate-500 uppercase">Alignment</span>
                    <span className="text-slate-300">{alignment}</span>
                 </div>
              </div>
            </div>

            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/3">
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
