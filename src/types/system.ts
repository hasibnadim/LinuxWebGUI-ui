export type CpuLive = {
  utilization: {
    total: number;
    user: number;
    system: number;
    idle: number;
    iowait: number;
  };
  frequencyMHz: number;
  loadAverage: { one: number; five: number; fifteen: number };
  uptime: string;
  uptimeSeconds: number;
  processCount: number;
  topProcesses: Array<{
    pid: string;
    user: string;
    cpu: number;
    mem: number;
    command: string;
  }>;
};

export type CpuInfo = {
  model: string;
  vendor: string;
  architecture: string;
  cores: number;
  threads: number;
  sockets: number;
  threadsPerCore: number;
  family: string;
  stepping: string;
  maxMHz?: number;
  minMHz?: number;
  bogomips: string;
  byteOrder: string;
  opModes: string;
  virtualization: string;
  addressSizes: string;
  caches: { l1d: string; l1i: string; l2: string; l3: string };
  numa: { nodes: string; node0Cpus: string };
  onlineCpus: string;
  flags: string[];
  vulnerabilities: Record<string, string>;
  live: CpuLive;
};

export type MemoryInfo = {
  ram: {
    total: number;
    used: number;
    free: number;
    available: number;
    cached: number;
    buffers: number;
    shared: number;
    usagePercent: number;
  };
  swap: {
    total: number;
    used: number;
    free: number;
    usagePercent: number;
    devices: Array<{
      device: string;
      type: string;
      size: number;
      used: number;
    }>;
  };
  details: {
    dirty: number;
    writeback: number;
    mapped: number;
    slab: number;
    commitLimit: number;
    committedAS: number;
  };
  topProcesses: Array<{
    pid: string;
    user: string;
    mem: number;
    cpu: number;
    command: string;
  }>;
};

export type DiskInfo = {
  summary: {
    diskCount: number;
    totalCapacity: number;
    rootUsagePercent: number;
    rootUsed: number;
    rootSize: number;
    mountCount: number;
    totalUsedApprox: number;
    smartAvailable?: boolean;
  };
  filesystems: Array<{
    filesystem: string;
    fstype: string;
    size: number;
    used: number;
    available: number;
    usagePercent: number;
    mount: string;
  }>;
  blockDevices: Array<{
    name: string;
    size: number;
    type: string;
    fstype: string;
    mount: string;
    model: string;
    rotational: boolean;
    removable: boolean;
  }>;
  inodes: Array<{
    filesystem: string;
    inodes: number;
    used: number;
    free: number;
    usagePercent: number;
    mount: string;
  }>;
  inodeHotspots?: Array<{
    filesystem: string;
    inodes: number;
    used: number;
    free: number;
    usagePercent: number;
    mount: string;
  }>;
  ioRates?: Array<{
    device: string;
    readBytesPerSec: number;
    writeBytesPerSec: number;
    readOpsPerSec: number;
    writeOpsPerSec: number;
    utilPercent: number;
  }>;
  smart?: Array<{
    device: string;
    model: string;
    health: string;
    passed: boolean | null;
    temperature?: number;
    powerOnHours?: number;
    reallocatedSectors?: number;
    available: boolean;
    message?: string;
  }>;
};

export type LargestDirsResult = {
  path: string;
  entries: Array<{ size: number; path: string }>;
};
