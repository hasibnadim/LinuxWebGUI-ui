import React, { useEffect, useState, useRef } from "react";
import { useSocket } from "@/hooks/useSocket";
import { Cpu, Zap, Shield, Activity, TrendingUp, Server, HardDrive, RefreshCcw } from "lucide-react";

interface CPUInfo {
  [key: string]: string;
}

interface CPUSection {
  title: string;
  icon: React.ReactNode;
  items: Array<{
    label: string;
    value: string | number;
    unit?: string;
    description?: string;
  }>;
}

interface UtilizationData {
  timestamp: number;
  utilization: number;
}

const CpuPage: React.FC = () => {
  const { action, socket } = useSocket();
  const [cpuInfo, setCpuInfo] = useState<CPUInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [utilizationHistory, setUtilizationHistory] = useState<UtilizationData[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>(0);

  useEffect(() => {
    socket.current?.on("ssh:action:cpu", (data: CPUInfo) => {
      setCpuInfo(data);
      setIsLoading(false);
      
      // Update utilization history
      const utilization = parseFloat(data["CPU Utilization (%)"] || "0");
      setUtilizationHistory(prev => {
        const newHistory = [...prev, { timestamp: Date.now(), utilization }];
        // Keep only last 60 data points (60 seconds)
        return newHistory.slice(-60);
      });
    });

    return () => {
      socket.current?.off("ssh:action:cpu");
    };
  }, [socket]);

  useEffect(() => {
    action("ssh:action:cpu");
  }, [action]);

  useEffect(() => {
    const interval = setInterval(() => {
      action("ssh:action:cpu");
    }, 1000);

    return () => clearInterval(interval);
  }, [action]);

  // Draw utilization graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set actual canvas size for high-DPI displays
    const scale = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    canvas.width = rect.width * scale;
    canvas.height = rect.height * scale;
    
    // Scale the context to match the device pixel ratio
    ctx.scale(scale, scale);

    const drawGraph = () => {
      const width = rect.width;
      const height = rect.height;
      
      // Clear canvas
      ctx.clearRect(0, 0, width, height);
      
      // Enable antialiasing for smooth lines
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // Draw grid
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      
      // Horizontal grid lines
      for (let i = 0; i <= 10; i++) {
        const y = (height / 10) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      
      // Vertical grid lines
      for (let i = 0; i <= 12; i++) {
        const x = (width / 12) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      
      if (utilizationHistory.length > 1) {
        // Draw utilization line with antialiasing
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        
        utilizationHistory.forEach((data, index) => {
          const x = (width / 59) * index;
          const y = height - (data.utilization / 100) * height;
          
          if (index === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });
        
        ctx.stroke();
        
        // Fill area under line
        ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
        ctx.beginPath();
        ctx.moveTo(0, height);
        
        utilizationHistory.forEach((data, index) => {
          const x = (width / 59) * index;
          const y = height - (data.utilization / 100) * height;
          ctx.lineTo(x, y);
        });
        
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
      }
      
      // Draw labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      
      // Y-axis labels (0%, 50%, 100%)
      ctx.fillText('100%', 5, 12);
      ctx.fillText('50%', 5, height / 2);
      ctx.fillText('0%', 5, height - 8);

    };

    const animate = () => {
      drawGraph();
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [utilizationHistory]);

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  if (!cpuInfo) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-600">Loading CPU information...</p>
        </div>
        <button
          onClick={() => action("ssh:action:cpu")}
          disabled={isLoading}
          className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 flex items-center space-x-2"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5a1 1 0 011 1h5a1 1 0 011 1v5a1 1 0 01-1-1h-5a1 1 0 00-1-1v-5a1 1 0 00-1 1z"
            />
          </svg>
          {isLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>
    );
  }

  const cpuSections: CPUSection[] = [
    {
      title: "Performance Metrics",
      icon: <TrendingUp className="w-5 h-5 text-yellow-500" />,
      items: [
        { label: "Base Speed (MHz)", value: cpuInfo["Base Speed (MHz)"] || "Unknown" },
        { label: "CPU Utilization (%)", value: cpuInfo["CPU Utilization (%)"] || "Unknown", unit: "%" },
        { label: "BogoMIPS", value: cpuInfo.BogoMIPS || "Unknown" },
        { label: "Total Processes", value: cpuInfo["Total Processes"] || "Unknown" },
      ]
    },
    {
      title: "System Load",
      icon: <Server className="w-5 h-5 text-orange-500" />,
      items: [
        { label: "Load Average (1min)", value: cpuInfo["Load Average (1min)"] || "Unknown" },
        { label: "Load Average (5min)", value: cpuInfo["Load Average (5min)"] || "Unknown" },
        { label: "Load Average (15min)", value: cpuInfo["Load Average (15min)"] || "Unknown" },
        { label: "System Uptime", value: cpuInfo["System Uptime"] || "Unknown" },
      ]
    },
    {
      title: "Processor Details",
      icon: <Cpu className="w-5 h-5 text-blue-500" />,
      items: [
        { label: "Vendor ID", value: cpuInfo["Vendor ID"] || "Unknown" },
        { label: "CPU Family", value: cpuInfo["CPU family"] || "Unknown" },
        { label: "Model", value: cpuInfo.Model || "Unknown" },
        { label: "Stepping", value: cpuInfo.Stepping || "Unknown" },
        { label: "Byte Order", value: cpuInfo["Byte Order"] || "Unknown" },
      ]
    },
    {
      title: "Cache Memory",
      icon: <HardDrive className="w-5 h-5 text-purple-500" />,
      items: [
        {
          label: "L1d Cache",
          value: cpuInfo["L1d cache"] || "Unknown",
        },
        {
          label: "L1i Cache",
          value: cpuInfo["L1i cache"] || "Unknown",
        },
        {
          label: "L2 Cache",
          value: cpuInfo["L2 cache"] || "Unknown",
        },
        {
          label: "L3 Cache",
          value: cpuInfo["L3 cache"] || "Unknown",
        },
      ],
    },
    {
      title: "Operating Modes",
      icon: <Shield className="w-5 h-5 text-green-500" />,
      items: [
        { label: "Address Sizes", value: cpuInfo["Address sizes"] || "Unknown" },
        { label: "CPU op-mode(s)", value: cpuInfo["CPU op-mode(s)"] || "Unknown" },
        { label: "Virtualization Type", value: cpuInfo["Virtualization type"] || "Unknown" },
        { label: "Hypervisor Vendor", value: cpuInfo["Hypervisor vendor"] || "Unknown" },
      ]
    },
    {
      title: "Security Vulnerabilities",
      icon: <Shield className="w-5 h-5 text-red-500" />,
      items: [
        { label: "Gather data sampling", value: cpuInfo["Vulnerability Gather data sampling"] || "Unknown" },
        { label: "Itlb multihit", value: cpuInfo["Vulnerability Itlb multihit"] || "Unknown" },
        { label: "L1tf", value: cpuInfo["Vulnerability L1tf"] || "Unknown" },
        { label: "Mds", value: cpuInfo["Vulnerability Mds"] || "Unknown" },
        { label: "Meltdown", value: cpuInfo["Vulnerability Meltdown"] || "Unknown" },
        { label: "Mmio stale data", value: cpuInfo["Vulnerability Mmio stale data"] || "Unknown" },
        { label: "Retbleed", value: cpuInfo["Vulnerability Retbleed"] || "Unknown" },
        { label: "Spec rstack overflow", value: cpuInfo["Vulnerability Spec rstack overflow"] || "Unknown" },
        { label: "Spec store bypass", value: cpuInfo["Vulnerability Spec store bypass"] || "Unknown" },
        { label: "Spectre v1", value: cpuInfo["Vulnerability Spectre v1"] || "Unknown" },
        { label: "Spectre v2", value: cpuInfo["Vulnerability Spectre v2"] || "Unknown" },
        { label: "Srbds", value: cpuInfo["Vulnerability Srbds"] || "Unknown" },
        { label: "Tsx async abort", value: cpuInfo["Vulnerability Tsx async abort"] || "Unknown" },
      ]
    },
    {
      title: "Topology",
      icon: <Activity className="w-5 h-5 text-orange-500" />,
      items: [
        { label: "NUMA Nodes", value: cpuInfo["NUMA node(s)"] || "Unknown" },
        {
          label: "NUMA Node 0 CPUs",
          value: cpuInfo["NUMA node0 CPU(s)"] || "Unknown",
        },
        {
          label: "On-line CPU List",
          value: cpuInfo["On-line CPU(s) list"] || "Unknown",
        },
        { label: "Socket(s)", value: cpuInfo.Socket || "Unknown" },
      ]
    },
  ];

  const currentUtilization = parseFloat(cpuInfo["CPU Utilization (%)"] || "0");
  const getUtilizationColor = (utilization: number) => {
    if (utilization < 50) return "text-green-600";
    if (utilization < 75) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="space-y-3 lg:space-y-6 p-3 lg:p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-2 md:mb-6 font-sans">
        <div>
          <h1 className="text-base lg:text-3xl font-bold text-gray-900 mb-2">
            Processor Information
          </h1>
          <p className="hidden lg:block text-gray-600">
            Detailed CPU specifications and performance metrics
          </p>
        </div>
        <button
          onClick={() => action("ssh:action:cpu")}
          disabled={isLoading}
          className="bg-blue-500 text-white flex item-center gap-1 px-3 py-1 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 flex items-center space-x-2"
        >
          <RefreshCcw size={20} className="m-0" />
          <span className="hidden lg:inline text-base">{isLoading ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* CPU Utilization Graph */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <TrendingUp className="w-8 h-8 text-blue-600 mr-3" />
            <div>
              <h3 className="text-base md:text-lg font-semibold text-gray-900">CPU Utilization</h3>
              <p className="hidden lg:block text-sm text-gray-600">Real-time utilization over the last 60 seconds</p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-lg md:text-3xl font-bold ${getUtilizationColor(currentUtilization)}`}>
              {currentUtilization.toFixed(1)}%
            </div>
            <div className="text-xs md:text-sm text-gray-600">Current</div>
          </div>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <canvas
            ref={canvasRef}
            width={600}
            height={200}
            className="w-full h-auto"
          />
        </div>
      </div>

      {/* CPU Overview Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-lg">
          <div className="flex items-center mb-4 gap-2">
            <Cpu className="w-8 h-8 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              {cpuInfo["Model name"] || "Unknown"}
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
              <div className="text-2xl font-bold text-blue-600">
                {cpuInfo["CPU(s)"] || "-"}
              </div>
              <div className="text-sm text-gray-600">Logical Cores</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
              <div className="text-2xl font-bold text-green-600">
                {cpuInfo["Core(s) per socket"] || "-"}
              </div>
              <div className="text-sm text-gray-600">Physical Cores</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
              <div className="text-2xl font-bold text-purple-600">
                {cpuInfo.Architecture || "-"}
              </div>
              <div className="text-sm text-gray-600">Architecture</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
              <div
                className="text-lg font-semibold text-gray-900 truncate"
                title={cpuInfo["Model name"] || "Unknown"}
              >
                {cpuInfo["Base Speed (MHz)"] || "Unknown"}
              </div>
              <div className="text-sm text-gray-600">Base Speed (MHz)</div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-6 shadow-lg">
          <div className="flex items-center mb-4">
            <Zap className="w-8 h-8 text-purple-600" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Performance
              </h3>
              <p className="text-sm text-gray-600">
                Clock speeds and processing power
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
              <span className="text-sm text-gray-600">CPU Utilization</span>
              <span className="font-mono font-semibold">
                {cpuInfo["CPU Utilization (%)"] || "Unknown"}%
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
              <span className="text-sm text-gray-600">Total Processes</span>
              <span className="font-mono font-semibold">
                {cpuInfo["Total Processes"] || "Unknown"}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
              <span className="text-sm text-gray-600">System Uptime</span>
              <span className="font-mono font-semibold">
                {cpuInfo["System Uptime"] || "Unknown"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Information Sections */}
      <div className="space-y-6">
        {cpuSections.map((section) => (
          <div
            key={section.title}
            className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden"
          >
            <button
              onClick={() => toggleSection(section.title)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors border-b border-gray-200"
            >
              <div className="flex items-center space-x-3">
                {section.icon}
                <h3 className="text-lg font-semibold text-gray-900">
                  {section.title}
                </h3>
              </div>
              <svg
                className={`w-5 h-5 transform transition-transform ${
                  expandedSection === section.title ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7 7"
                />
              </svg>
            </button>

            {expandedSection === section.title && (
              <div className="p-4 space-y-3">
                {section.items.map((item, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0"
                  >
                    <div>
                      <span className="text-sm font-medium text-gray-600">
                        {item.label}
                      </span>
                      {item.description && (
                        <span className="text-xs text-gray-500 ml-2">
                          ({item.description})
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-semibold text-gray-900">
                        {item.value}
                        {item.unit && (
                          <span className="text-sm text-gray-500 ml-1">
                            {item.unit}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CpuPage;
