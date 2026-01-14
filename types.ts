
export enum AllocatorType {
  STANDARD = 'Standard (new/delete)',
  POOL = 'Pool Allocator',
  STACK = 'Stack Allocator',
  JEMALLOC = 'jemalloc (Sim)',
}

export enum WorkloadProfile {
  MUTEX_CONTENTION = 'Mutex Contention',
  ATOMIC_OPS = 'Atomic Performance',
  PRODUCER_CONSUMER = 'Producer-Consumer',
  THREAD_SPAWN = 'Thread Creation'
}

export enum ObjectSize {
  SMALL = 'Small Struct (32B)',
  MEDIUM = 'Medium Class (256B)',
  LARGE = 'Large Object (4KB)',
}

export enum Alignment {
  BYTE_8 = '8-byte',
  BYTE_16 = '16-byte',
  BYTE_32 = '32-byte',
}

export interface MetricPoint {
  time: number;
  val1: number; // Throughput or Latency
  val2: number; // Contention or Overhead
}

export interface HeapBlock {
  id: number;
  type: 'used' | 'free' | 'metadata' | 'pool_chunk';
  recent: boolean;
  size: number;
}
