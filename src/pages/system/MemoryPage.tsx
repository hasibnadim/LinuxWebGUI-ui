import React, { useEffect, useState, useRef } from "react";
import { useSocket } from "@/hooks/useSocket";
import {
  MemoryStick,
  HardDrive,
  Activity,
  TrendingUp,
  Server,
  Zap,
  RefreshCcw,
} from "lucide-react";

interface MemoryInfo {
  [key: string]: string;
}

interface MemorySection {
  title: string;
  icon: React.ReactNode;
  items: Array<{
    label: string;
    value: string | number;
    unit?: string;
    description?: string;
  }>;
}

interface MemoryUsageData {
  timestamp: number;
  usage: number;
}

const MemoryPage: React.FC = () => {
  const { action, socket } = useSocket();
  const [memoryInfo, setMemoryInfo] = useState<MemoryInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [usageHistory, setUsageHistory] = useState<MemoryUsageData[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>(0);

  useEffect(() => {
    const currentSocket = socket.current;
    currentSocket?.on("ssh:action:memory", (data: MemoryInfo) => {
      setMemoryInfo(data);
      setIsLoading(false);

      // Update usage history based on memory usage percentage
      const usagePercentage = parseFloat(data["Memory Usage (%)"] || "0");
      setUsageHistory((prev) => {
        const newHistory = [
          ...prev,
          { timestamp: Date.now(), usage: usagePercentage },
        ];
        // Keep only last 60 data points (60 seconds)
        return newHistory.slice(-60);
      });
    });

    return () => {
      currentSocket?.off("ssh:action:memory");
    };
  }, [socket]);

  useEffect(() => {
    action("ssh:action:memory");
  }, [action]);

  useEffect(() => {
    const interval = setInterval(() => {
      action("ssh:action:memory");
    }, 1000);

    return () => clearInterval(interval);
  }, [action]);

  // Draw memory usage graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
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
      ctx.imageSmoothingQuality = "high";

      // Draw grid
      ctx.strokeStyle = "#e5e7eb";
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

      if (usageHistory.length > 1) {
        // Draw usage line with antialiasing
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();

        usageHistory.forEach((data, index) => {
          const x = (width / 59) * index;
          const y = height - (data.usage / 100) * height;

          if (index === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });

        ctx.stroke();

        // Fill area under line
        ctx.fillStyle = "rgba(16, 185, 129, 0.1)";
        ctx.beginPath();
        ctx.moveTo(0, height);

        usageHistory.forEach((data, index) => {
          const x = (width / 59) * index;
          const y = height - (data.usage / 100) * height;
          ctx.lineTo(x, y);
        });

        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
      }

      // Draw labels
      ctx.fillStyle = "#6b7280";
      ctx.font = "11px system-ui, -apple-system, sans-serif";
      ctx.textBaseline = "middle";

      // Y-axis labels (0%, 50%, 100%)
      ctx.fillText("100%", 5, 12);
      ctx.fillText("50%", 5, height / 2);
      ctx.fillText("0%", 5, height - 8);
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
  }, [usageHistory]);

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  if (!memoryInfo) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-600">Loading memory information...</p>
        </div>
      </div>
    );
  }

  const memorySections: MemorySection[] = [
    {
      title: "Memory Overview",
      icon: <MemoryStick className="w-5 h-5 text-blue-500" />,
      items: [
        { label: "Total Memory", value: memoryInfo.MemTotal || "Unknown" },
        { label: "Free Memory", value: memoryInfo.MemFree || "Unknown" },
        {
          label: "Available Memory",
          value: memoryInfo.MemAvailable || "Unknown",
        },
        { label: "Shared Memory", value: memoryInfo.Shmem || "Unknown" },
        { label: "Buffers", value: memoryInfo.Buffers || "Unknown" },
        { label: "Cached", value: memoryInfo.Cached || "Unknown" },
      ],
    },
    {
      title: "Swap Memory",
      icon: <HardDrive className="w-5 h-5 text-orange-500" />,
      items: [
        { label: "Total Swap", value: memoryInfo.SwapTotal || "Unknown" },
        {
          label: "Used Swap",
          value:
            memoryInfo.SwapTotal && memoryInfo.SwapFree
              ? `${(parseFloat(memoryInfo.SwapTotal.replace(/[^0-9.]/g, "")) - parseFloat(memoryInfo.SwapFree.replace(/[^0-9.]/g, ""))).toFixed(0)} kB`
              : "Unknown",
        },
        { label: "Free Swap", value: memoryInfo.SwapFree || "Unknown" },
        {
          label: "Swap Usage (%)",
          value: memoryInfo["Swap Usage (%)"] || "0",
          unit: "%",
        },
      ],
    },
    {
      title: "Memory Activity",
      icon: <Activity className="w-5 h-5 text-purple-500" />,
      items: [
        { label: "Active", value: memoryInfo.Active || "Unknown" },
        { label: "Inactive", value: memoryInfo.Inactive || "Unknown" },
        {
          label: "Active(anon)",
          value: memoryInfo["Active(anon)"] || "Unknown",
        },
        {
          label: "Active(file)",
          value: memoryInfo["Active(file)"] || "Unknown",
        },
        {
          label: "Inactive(anon)",
          value: memoryInfo["Inactive(anon)"] || "Unknown",
        },
        {
          label: "Inactive(file)",
          value: memoryInfo["Inactive(file)"] || "Unknown",
        },
        { label: "AnonPages", value: memoryInfo.AnonPages || "Unknown" },
        { label: "Mapped", value: memoryInfo.Mapped || "Unknown" },
      ],
    },
    {
      title: "System Memory",
      icon: <Server className="w-5 h-5 text-green-500" />,
      items: [
        { label: "Dirty", value: memoryInfo.Dirty || "Unknown" },
        { label: "Writeback", value: memoryInfo.Writeback || "Unknown" },
        { label: "Slab", value: memoryInfo.Slab || "Unknown" },
        { label: "SReclaimable", value: memoryInfo.SReclaimable || "Unknown" },
        { label: "SUnreclaim", value: memoryInfo.SUnreclaim || "Unknown" },
        { label: "KernelStack", value: memoryInfo.KernelStack || "Unknown" },
        { label: "PageTables", value: memoryInfo.PageTables || "Unknown" },
        { label: "CommitLimit", value: memoryInfo.CommitLimit || "Unknown" },
      ],
    },
  ];

  const currentUsage = parseFloat(memoryInfo["Memory Usage (%)"] || "0");
  const getUsageColor = (usage: number) => {
    if (usage < 50) return "text-green-600";
    if (usage < 75) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-base lg:text-3xl font-bold text-gray-900 mb-2">
            Memory Information
          </h1>
          <p className="hidden lg:block text-gray-600">
            Detailed memory specifications and usage metrics
          </p>
        </div>
        <button
          onClick={() => action("ssh:action:memory")}
          disabled={isLoading}
          className="bg-blue-500 text-white flex item-center gap-1 px-3 py-1 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 flex items-center space-x-2"
        >
          <RefreshCcw size={20} className="m-0" />
          <span className="hidden lg:inline text-base">
            {isLoading ? "Refreshing..." : "Refresh"}
          </span>
        </button>
      </div>

      {/* Memory Usage Graph */}
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <TrendingUp className="w-8 h-8 text-green-600 mr-3" />
            <div>
              <h3 className="text-base md:text-lg font-semibold text-gray-900">
                Memory Usage
              </h3>
              <p className="hidden lg:block text-sm text-gray-600">
                Real-time memory usage over the last 60 seconds
              </p>
            </div>
          </div>
          <div className="text-right">
            <div
              className={`text-lg md:text-3xl font-bold ${getUsageColor(currentUsage)}`}
            >
              {currentUsage.toFixed(1)}%
            </div>
            <div className="text-xs md:text-sm text-gray-600">Current Usage</div>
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

      {/* Memory Overview Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-lg">
          <div className="flex items-center mb-4 gap-2">
            <MemoryStick className="w-8 h-8 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              Physical Memory
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
              <div className="text-2xl font-bold text-blue-600">
                {memoryInfo.MemTotal || "-"}
              </div>
              <div className="text-sm text-gray-600">Total</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
              <div className="text-2xl font-bold text-red-600">
                {memoryInfo.MemTotal && memoryInfo.MemAvailable
                  ? (() => {
                      const totalStr = memoryInfo.MemTotal;
                      const availableStr = memoryInfo.MemAvailable;
                      const totalMatch = totalStr.match(
                        /([\d.]+)\s*(GiB|MiB|KiB)/,
                      );
                      const availableMatch = availableStr.match(
                        /([\d.]+)\s*(GiB|MiB|KiB)/,
                      );

                      if (totalMatch && availableMatch) {
                        const totalValue = parseFloat(totalMatch[1]);
                        const totalUnit = totalMatch[2];
                        const availableValue = parseFloat(availableMatch[1]);
                        const availableUnit = availableMatch[2];

                        const totalInKiB =
                          totalUnit === "GiB"
                            ? totalValue * 1024 * 1024
                            : totalUnit === "MiB"
                              ? totalValue * 1024
                              : totalValue;
                        const availableInKiB =
                          availableUnit === "GiB"
                            ? availableValue * 1024 * 1024
                            : availableUnit === "MiB"
                              ? availableValue * 1024
                              : availableValue;

                        const usedInKiB = totalInKiB - availableInKiB;

                        if (usedInKiB >= 1024 * 1024) {
                          return `${(usedInKiB / (1024 * 1024)).toFixed(1)} GiB`;
                        } else if (usedInKiB >= 1024) {
                          return `${(usedInKiB / 1024).toFixed(1)} MiB`;
                        } else {
                          return `${usedInKiB.toFixed(0)} KiB`;
                        }
                      }
                      return "-";
                    })()
                  : "-"}
              </div>
              <div className="text-sm text-gray-600">Used</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
              <div className="text-2xl font-bold text-green-600">
                {memoryInfo.MemFree || "-"}
              </div>
              <div className="text-sm text-gray-600">Free</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border border-gray-200">
              <div className="text-2xl font-bold text-purple-600">
                {memoryInfo.MemAvailable || "-"}
              </div>
              <div className="text-sm text-gray-600">Available</div>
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
                Memory usage and swap status
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
              <span className="text-sm text-gray-600">Memory Usage</span>
              <span className="font-mono font-semibold">
                {memoryInfo["Memory Usage (%)"] || "Unknown"}%
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
              <span className="text-sm text-gray-600">Shared Memory</span>
              <span className="font-mono font-semibold">
                {memoryInfo.Shmem || "Unknown"}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
              <span className="text-sm text-gray-600">Cache</span>
              <span className="font-mono font-semibold">
                {memoryInfo.Cached || "Unknown"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Information Sections */}
      <div className="space-y-6">
        {memorySections.map((section) => (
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

export default MemoryPage;
