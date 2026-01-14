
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
  const [stats, setStats] = useState({ 
    ops: 0, 
    contention: 0, 
    atomicOps: 0,
    allocTime: 0,
    totalAllocations: 0,
    freeListSize: 0,
    peakUsage: 0,
    fragmentation: 0,
    pressureIndex: 0,
    diagnostics: [] as string[]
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
    setMetrics([]);
    addLog(`[Init] Allocated ${objectCount.toLocaleString()} objects, size ${objectSize}.`);
    addLog(`[Config] Alignment: ${alignment}.`);
    addLog(`[Warmup] Commencing ${iterations} averaged iterations...`);

    timerRef.current = window.setInterval(() => {
      setStats(prevStats => {
        const isStack = allocator === AllocatorType.STACK;
        const isPool = allocator === AllocatorType.POOL;
        const isStandard = allocator === AllocatorType.STANDARD;
        
        const jitterReduction = Math.sqrt(iterations);
        const randomFactor = () => (Math.random() - 0.5) / jitterReduction;
        
        const sizePenalty = objectSize === ObjectSize.SMALL ? 1.0 : objectSize === ObjectSize.MEDIUM ? 1.8 : 4.5;
        const countPenalty = 1 + (objectCount / 200000);
        const alignmentFactor = alignment === Alignment.BYTE_8 ? 1.0 : alignment === Alignment.BYTE_16 ? 1.05 : 1.15;
        
        const baseOps = (isPool ? 1200000 : isStack ? 1800000 : 600000) / (sizePenalty * countPenalty * alignmentFactor);
        const threadImpact = threads > 8 ? (threads / 3.5) : 1;
        const contentionVal = workload === WorkloadProfile.MUTEX_CONTENTION 
          ? (Math.random() * threads * 6) / jitterReduction 
          : Math.random() * 2;
        
        const currentOps = Math.floor((baseOps / threadImpact) * (1 + randomFactor()));

        // SIMULATE ISSUES
        const diagnostics: string[] = [];
        let pressure = 0;

        if (threads > 32 && workload === WorkloadProfile.MUTEX_CONTENTION) {
          diagnostics.push("FALSE SHARING DETECTED");
          pressure += 40;
        }
        if (objectCount > 80000 && isStandard) {
          diagnostics.push("FRAGMENTATION CRITICAL");
          pressure += 30;
        }
        if (alignment === Alignment.BYTE_8 && threads > 16) {
          diagnostics.push("CACHE LINE MISALIGNMENT");
          pressure += 20;
        }
        if (isStack && objectCount > 50000) {
          diagnostics.push("STACK OVERFLOW RISK");
          pressure += 50;
        }
        
        pressure = Math.min(100, pressure + (contentionVal * 2));

        const nextPoint = {
          time: Date.now(),
          val1: isPool ? 85 + (15 * randomFactor()) : 30 + (70 * randomFactor()),
          val2: contentionVal
        };

        setMetrics(m => [...m, nextPoint].slice(-30));

        // Update Heap
        setHeapBlocks(prevBlocks => {
          const blocksToFill = objectSize === ObjectSize.SMALL ? 1 : objectSize === ObjectSize.MEDIUM ? 2 : 4;
          if (isStack) {
            const fillLimit = Math.floor((Math.random() * prevBlocks.length));
            return prevBlocks.map((b, i) => ({ ...b, type: i < fillLimit ? 'used' : 'free', recent: Math.abs(i-fillLimit) < blocksToFill }));
          } else {
            return prevBlocks.map(b => (Math.random() > 0.95 ? { ...b, type: Math.random() > 0.6 ? 'used' : 'free', recent: true } : { ...b, recent: false }));
          }
        });

        return {
          ops: currentOps,
          contention: contentionVal,
          atomicOps: workload === WorkloadProfile.ATOMIC_OPS ? 2500000 + (Math.random() * 500000) : 0,
          allocTime: (isPool ? 8 : isStack ? 3 : 45) * sizePenalty * alignmentFactor,
          totalAllocations: prevStats.totalAllocations + Math.floor(currentOps / 10),
          freeListSize: isPool ? Math.max(0, objectCount - Math.floor(objectCount * 0.7)) : 0,
          peakUsage: isStack ? Math.max(prevStats.peakUsage, objectCount * 0.8) : 0,
          fragmentation: isStandard ? (15 + (alignment === Alignment.BYTE_32 ? 10 : 0)) : isPool ? 2 : 0,
          pressureIndex: pressure,
          diagnostics
        };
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
              <span className="font-light">Diagnostics Suite</span>
            </h1>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                Author: <span className="text-slate-300">Bambang Hutagalung</span>
              </span>
              <span className="text-slate-700">|</span>
              <span className="text-[10px] font-mono uppercase tracking-widest">
                STATUS: <span className={stats.pressureIndex > 70 ? "text-red-500 animate-pulse" : "text-blue-400"}>
                  {stats.pressureIndex > 70 ? "SYSTEM CRITICAL" : "NOMINAL"}
                </span>
              </span>
            </div>
          </div>
          <div className="flex gap-4">
             <div className="text-right">
                <div className="text-[10px] text-slate-500 font-mono uppercase">Latency</div>
                <div className="text-lg font-bold text-blue-400 font-mono">{stats.allocTime.toFixed(1)}ns</div>
             </div>
             <div className="text-right border-l border-slate-800 pl-4">
                <div className="text-[10px] text-slate-500 font-mono uppercase">Throughput</div>
                <div className="text-lg font-bold text-green-400 font-mono">{(stats.ops / 1000).toFixed(1)}k</div>
             </div>
          </div>
        </header>

        <div className="flex-1 flex gap-6 min-h-0">
          <section className="flex-[3] flex flex-col cyber-panel rounded-xl overflow-hidden p-4">
            <div className="flex-1 min-h-0">
              <HeapMap blocks={heapBlocks} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="bg-black/60 p-3 rounded font-mono text-[10px] border border-slate-800/80">
                 <div className="text-slate-600 mb-1 border-b border-slate-900 pb-1 uppercase">Event Log</div>
                 <div className="h-16 overflow-hidden">
                   {logs.map((log, i) => <div key={i} className={i === 0 ? 'text-green-400' : 'text-slate-500'}>{log}</div>)}
                 </div>
              </div>
              <div className="bg-red-950/20 p-3 rounded font-mono text-[10px] border border-red-900/30">
                 <div className="text-red-500/80 mb-1 border-b border-red-900/40 pb-1 uppercase font-bold">Hardware Conflicts</div>
                 <div className="space-y-1">
                   {stats.diagnostics.length > 0 ? stats.diagnostics.map((d, i) => (
                     <div key={i} className="text-red-400 flex items-center gap-2">
                       <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping"></span> {d}
                     </div>
                   )) : <div className="text-slate-600 italic">No critical conflicts found.</div>}
                 </div>
              </div>
            </div>
          </section>

          <aside className="flex-[1] flex flex-col gap-4">
            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/4">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex justify-between">
                 Contention <span>{stats.contention.toFixed(1)}ms</span>
               </h3>
               <div className="flex-1">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={metrics}>
                     <Line type="stepAfter" dataKey="val2" stroke="#ef4444" strokeWidth={2} dot={false} isAnimationActive={false} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
            </div>

            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/4">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Pressure Index</h3>
               <div className="flex-1 flex flex-col justify-center">
                  <div className="text-3xl font-black font-mono text-center mb-2" style={{ color: `hsl(${120 - stats.pressureIndex * 1.2}, 70%, 50%)` }}>
                    {stats.pressureIndex.toFixed(0)}%
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                    <div className="h-full transition-all duration-300" style={{ width: `${stats.pressureIndex}%`, backgroundColor: `hsl(${120 - stats.pressureIndex * 1.2}, 70%, 50%)` }}></div>
                  </div>
               </div>
            </div>

            <div className="cyber-panel p-4 rounded-xl flex flex-col h-2/4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Internal State</h3>
              <div className="flex-1 flex flex-col justify-between font-mono text-[11px]">
                 <div className="flex justify-between border-b border-slate-800/50 pb-1">
                   <span className="text-slate-500 uppercase">Allocations</span>
                   <span className="text-blue-400">{stats.totalAllocations.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between border-b border-slate-800/50 pb-1">
                   <span className="text-slate-500 uppercase">Fragmentation</span>
                   <span className={stats.fragmentation > 20 ? "text-red-400" : "text-green-400"}>{stats.fragmentation.toFixed(1)}%</span>
                 </div>
                 <div className="flex justify-between border-b border-slate-800/50 pb-1">
                   <span className="text-slate-500 uppercase">Peak Depth</span>
                   <span className="text-yellow-400">{stats.peakUsage.toFixed(0)}</span>
                 </div>
                 <div className="flex justify-between items-center py-2">
                    <span className="text-slate-500 uppercase">Thread Drift</span>
                    <div className="flex gap-0.5">
                      {[...Array(8)].map((_, i) => (
                        <div key={i} className={`w-1.5 h-3 rounded-sm ${i < (stats.contention / 2) ? 'bg-orange-500 shadow-[0_0_5px_rgba(249,115,22,0.5)]' : 'bg-slate-800'}`}></div>
                      ))}
                    </div>
                 </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default App;
