
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { HeapMap } from './components/HeapMap';
import { AllocatorType, WorkloadProfile, MetricPoint, HeapBlock } from './types';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';

const GRID_SIZE = 1200;

const App: React.FC = () => {
  const [allocator, setAllocator] = useState<AllocatorType>(AllocatorType.POOL);
  const [workload, setWorkload] = useState<WorkloadProfile>(WorkloadProfile.MUTEX_CONTENTION);
  const [threads, setThreads] = useState(16);
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>(["[System] Ready for benchmark..."]);
  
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
    setLogs(prev => [msg, ...prev].slice(0, 5));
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
      addLog("[System] Benchmark halted.");
      return;
    }

    setIsRunning(true);
    setCurrentTime(0);
    setMetrics([]);
    addLog(`[Run] Initializing ${allocator} with ${threads} threads...`);

    timerRef.current = window.setInterval(() => {
      setCurrentTime(prev => {
        const nextTime = prev + 0.1;
        
        // Benchmarking Logic
        const isStack = allocator === AllocatorType.STACK;
        const isPool = allocator === AllocatorType.POOL;
        
        // Update Stats
        const baseOps = isPool ? 1200000 : isStack ? 1800000 : 600000;
        const threadImpact = threads > 8 ? (threads / 4) : 1;
        const contentionVal = workload === WorkloadProfile.MUTEX_CONTENTION ? Math.random() * threads * 5 : Math.random() * 2;
        
        setStats({
          ops: Math.floor((baseOps / threadImpact) + Math.random() * 50000),
          contention: contentionVal,
          atomicOps: workload === WorkloadProfile.ATOMIC_OPS ? 2500000 + (Math.random() * 500000) : 0,
          allocTime: isPool ? 8 : isStack ? 3 : 45 // nanoseconds
        });

        // Update Metrics Graph
        setMetrics(m => {
          const newPoint = {
            time: nextTime,
            val1: isPool ? 90 + Math.random() * 10 : 40 + Math.random() * 60,
            val2: contentionVal
          };
          return [...m, newPoint].slice(-30);
        });

        // Update Heap Map Visuals
        setHeapBlocks(prevBlocks => {
          if (isStack) {
            // Linear fill simulation
            const fillLevel = Math.floor((nextTime * 100) % GRID_SIZE);
            return prevBlocks.map((b, i) => ({
              ...b,
              type: i < fillLevel ? 'used' : 'free',
              recent: i === fillLevel
            }));
          } else if (isPool) {
            // Grid-like chunk simulation
            return prevBlocks.map(b => ({
              ...b,
              type: Math.random() > 0.4 ? 'pool_chunk' : 'free',
              recent: Math.random() > 0.98
            }));
          } else {
            // Fragmented random simulation
            return prevBlocks.map(b => {
              if (Math.random() > 0.95) return { ...b, type: Math.random() > 0.7 ? 'used' : 'free', recent: true };
              return { ...b, recent: false };
            });
          }
        });

        if (Math.floor(nextTime * 10) % 20 === 0) {
           addLog(`[Stats] Latency: ${isPool ? '8.2ns' : '42.1ns'} | Ops: ${baseOps.toLocaleString()}`);
        }

        return nextTime;
      });
    }, 100);
  }, [isRunning, allocator, threads, workload]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0a0c10] text-slate-200">
      <Sidebar 
        allocator={allocator} setAllocator={setAllocator}
        workload={workload} setWorkload={setWorkload}
        threads={threads} setThreads={setThreads}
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
              Author: <span className="text-blue-400">Bambang H</span> | Profile: {workload}
            </span>
          </div>
          <div className="flex gap-4 mb-1">
             <div className="text-right">
                <div className="text-[10px] text-slate-500 font-mono uppercase">High-Res Timing</div>
                <div className="text-lg font-bold text-blue-400 font-mono tracking-tighter">{stats.allocTime}ns</div>
             </div>
             <div className="text-right border-l border-slate-800 pl-4">
                <div className="text-[10px] text-slate-500 font-mono uppercase">Throughput</div>
                <div className="text-lg font-bold text-green-400 font-mono tracking-tighter">{(stats.ops / 1000).toFixed(1)}k/s</div>
             </div>
          </div>
        </header>

        <div className="flex-1 flex gap-6 min-h-0">
          <section className="flex-[3] flex flex-col cyber-panel rounded-xl overflow-hidden p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-green-500 animate-pulse' : 'bg-slate-600'}`}></span>
                {allocator} Memory Layout
              </h2>
              <div className="flex gap-4 text-[10px] font-mono">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-green-500/80 rounded-sm"></div> ALLOCATED</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-blue-500/40 rounded-sm"></div> POOL CHUNK</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-slate-700/50 rounded-sm"></div> FREE</div>
              </div>
            </div>

            <div className="flex-1 min-h-0 bg-black/40 rounded border border-slate-800 p-1">
              <div className="grid grid-cols-40 gap-px h-full overflow-hidden">
                {heapBlocks.map((block) => (
                  <div
                    key={block.id}
                    className={`
                      w-full aspect-square transition-all duration-200
                      ${block.type === 'used' ? 'bg-green-500' : 
                        block.type === 'pool_chunk' ? 'bg-blue-500/40 border border-blue-500/20' : 
                        'bg-slate-800/30'}
                      ${block.recent ? 'ring-2 ring-yellow-400 z-10 scale-125 shadow-lg' : ''}
                    `}
                  />
                ))}
              </div>
            </div>

            {/* Console Output */}
            <div className="mt-4 bg-black p-3 rounded font-mono text-[10px] border border-slate-800">
               <div className="text-slate-500 mb-1 border-b border-slate-900 pb-1 flex justify-between">
                 <span>STDOUT / BENCHMARK_LOG</span>
                 <span>UTF-8</span>
               </div>
               {logs.map((log, i) => (
                 <div key={i} className={`${i === 0 ? 'text-green-400' : 'text-slate-500'}`}>
                    {log}
                 </div>
               ))}
            </div>
          </section>

          <aside className="flex-[1] flex flex-col gap-6">
            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/2">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">System Contention</h3>
               <div className="flex-1">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={metrics}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                     <Line type="stepAfter" dataKey="val2" stroke="#ef4444" strokeWidth={2} dot={false} isAnimationActive={false} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
               <div className="mt-2 text-[10px] font-mono text-red-400 uppercase">
                  Mutex Lock Wait: {stats.contention.toFixed(2)}ms
               </div>
            </div>

            <div className="cyber-panel p-4 rounded-xl flex flex-col h-1/2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Thread-Safe Efficiency</h3>
              <div className="flex-1 flex flex-col justify-center">
                 <div className="flex justify-between items-end mb-1">
                   <span className="text-[10px] text-slate-500">ATOMIC OPS/SEC</span>
                   <span className="text-xs text-blue-400 font-mono">{(stats.atomicOps / 1000000).toFixed(2)}M</span>
                 </div>
                 <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${Math.min(100, stats.atomicOps / 30000)}%` }}></div>
                 </div>
                 
                 <div className="flex justify-between items-end mt-4 mb-1">
                   <span className="text-[10px] text-slate-500">MUTEX OVERHEAD</span>
                   <span className="text-xs text-red-400 font-mono">{workload === WorkloadProfile.MUTEX_CONTENTION ? 'HIGH' : 'LOW'}</span>
                 </div>
                 <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500 transition-all duration-300" style={{ width: `${workload === WorkloadProfile.MUTEX_CONTENTION ? 85 : 12}%` }}></div>
                 </div>
              </div>
            </div>
          </aside>
        </div>

        <footer className="grid grid-cols-4 gap-6 font-mono text-[10px] py-2 border-t border-slate-800">
           <div className="flex flex-col gap-1">
             <span className="text-slate-500 uppercase">Concurrency Model</span>
             <span className="text-blue-400">Lock-Free Atomics / PThreads</span>
           </div>
           <div className="flex flex-col gap-1">
             <span className="text-slate-500 uppercase">Clock Precision</span>
             <span className="text-yellow-400 uppercase">std::chrono::high_resolution</span>
           </div>
           <div className="flex flex-col gap-1">
             <span className="text-slate-500 uppercase">Cache Locality</span>
             <span className={allocator === AllocatorType.STACK ? "text-green-500 uppercase" : "text-yellow-500 uppercase"}>
                {allocator === AllocatorType.STACK ? "OPTIMAL (L1/L2)" : "NON-LINEAR"}
             </span>
           </div>
           <div className="flex flex-col gap-1 items-end">
             <span className="text-slate-500 uppercase">Target Arch</span>
             <span className="text-slate-300">x86_64 AVX-512</span>
           </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
