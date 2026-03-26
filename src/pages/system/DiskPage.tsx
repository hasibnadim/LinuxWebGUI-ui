import React, { useEffect, useState } from "react";
import { useSocket } from "@/hooks/useSocket";
import { HardDrive, Activity, Database, RefreshCw, Server } from "lucide-react";

interface DiskInfo {
  filesystem: string;
  size: string;
  used: string;
  available: string;
  usage: string;
  mount: string;
}

interface IOStats {
  device: string;
  tps: string;
  readKBs: string;
  writeKBs: string;
  awaitTime: string;
  util: string;
}

interface DiskData {
  diskInfo?: string;
  ioStats?: string;
  filesystemInfo?: string;
  error?: string;
}

const DiskPage: React.FC = () => {
  const { action, socket } = useSocket();
  const [diskData, setDiskData] = useState<DiskData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>(
    "disk-usage",
  );

  useEffect(() => {
    const currentSocket = socket.current;
    currentSocket?.on("ssh:action:disk", (data: DiskData) => {
      setDiskData(data);
      setIsLoading(false);
    });

    return () => {
      currentSocket?.off("ssh:action:disk");
    };
  }, [socket]);

  useEffect(() => {
    action("ssh:action:disk");
  }, [action]);

  const handleRefresh = () => {
    setIsLoading(true);
    action("ssh:action:disk");
  };

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const parseDiskInfo = (): DiskInfo[] => {
    if (!diskData?.diskInfo) return [];
    try {
      return JSON.parse(diskData.diskInfo);
    } catch {
      return [];
    }
  };

  const parseIOStats = (): IOStats[] => {
    if (!diskData?.ioStats) return [];
    try {
      return JSON.parse(diskData.ioStats);
    } catch {
      return [];
    }
  };

  const getUsageColor = (usage: string) => {
    const percentage = parseFloat(usage.replace("%", ""));
    if (percentage < 50) return "text-green-600";
    if (percentage < 75) return "text-yellow-600";
    if (percentage < 90) return "text-orange-600";
    return "text-red-600";
  };

  const getUtilColor = (util: string) => {
    const percentage = parseFloat(util.replace("%", ""));
    if (percentage < 25) return "text-green-600";
    if (percentage < 50) return "text-yellow-600";
    if (percentage < 75) return "text-orange-600";
    return "text-red-600";
  };

  if (!diskData) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-600">Loading disk information...</p>
        </div>
      </div>
    );
  }

  if (diskData.error) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <div className="text-red-500 text-lg font-semibold">Error</div>
          <p className="mt-2 text-gray-600">{diskData.error}</p>
        </div>
      </div>
    );
  }

  const diskInfo = parseDiskInfo();
  const ioStats = parseIOStats();

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-base lg:text-3xl font-bold text-gray-900 mb-2">
            Disk Information
          </h1>
          <p className="hidden lg:block text-gray-600">
            Detailed disk usage, I/O statistics and filesystem information
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isLoading}
          className="bg-blue-500 text-white flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
        >
          <RefreshCw size={20} className={isLoading ? "animate-spin" : ""} />
          <span className="hidden lg:inline">
            {isLoading ? "Refreshing..." : "Refresh"}
          </span>
        </button>
      </div>

      {/* Disk Usage Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-lg">
          <div className="flex items-center mb-4">
            <HardDrive className="w-8 h-8 text-blue-600 mr-3" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Total Disks
              </h3>
              <p className="text-sm text-gray-600">Mounted filesystems</p>
            </div>
          </div>
          <div className="text-3xl font-bold text-blue-600">
            {diskInfo.length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6 shadow-lg">
          <div className="flex items-center mb-4">
            <Database className="w-8 h-8 text-green-600 mr-3" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                I/O Devices
              </h3>
              <p className="text-sm text-gray-600">Disk devices monitored</p>
            </div>
          </div>
          <div className="text-3xl font-bold text-green-600">
            {ioStats.length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-6 shadow-lg">
          <div className="flex items-center mb-4">
            <Activity className="w-8 h-8 text-purple-600 mr-3" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                System Status
              </h3>
              <p className="text-sm text-gray-600">Overall health</p>
            </div>
          </div>
          <div className="text-3xl font-bold text-purple-600">
            {diskInfo.some((d) => parseFloat(d.usage.replace("%", "")) > 80)
              ? "Warning"
              : "Healthy"}
          </div>
        </div>
      </div>

      {/* Disk Usage Table */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden mb-6">
        <button
          onClick={() => toggleSection("disk-usage")}
          className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors border-b border-gray-200"
        >
          <div className="flex items-center space-x-3">
            <HardDrive className="w-5 h-5 text-blue-500" />
            <h3 className="text-lg font-semibold text-gray-900">Disk Usage</h3>
          </div>
          <svg
            className={`w-5 h-5 transform transition-transform ${
              expandedSection === "disk-usage" ? "rotate-180" : ""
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

        {expandedSection === "disk-usage" && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Filesystem
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Size
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Used
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Available
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Usage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mount Point
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {diskInfo.map((disk, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {disk.filesystem}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {disk.size}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {disk.used}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {disk.available}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`font-semibold ${getUsageColor(disk.usage)}`}
                      >
                        {disk.usage}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {disk.mount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* I/O Statistics */}
      {ioStats.length > 0 && (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden mb-6">
          <button
            onClick={() => toggleSection("io-stats")}
            className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors border-b border-gray-200"
          >
            <div className="flex items-center space-x-3">
              <Activity className="w-5 h-5 text-green-500" />
              <h3 className="text-lg font-semibold text-gray-900">
                I/O Statistics
              </h3>
            </div>
            <svg
              className={`w-5 h-5 transform transition-transform ${
                expandedSection === "io-stats" ? "rotate-180" : ""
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

          {expandedSection === "io-stats" && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Device
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      TPS
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Read KB/s
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Write KB/s
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Await (ms)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      % Util
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {ioStats.map((stat, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {stat.device}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {stat.tps}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {stat.readKBs}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {stat.writeKBs}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {stat.awaitTime}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span
                          className={`font-semibold ${getUtilColor(stat.util)}`}
                        >
                          {stat.util}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Filesystem Information */}
      {diskData.filesystemInfo && (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <button
            onClick={() => toggleSection("filesystem-info")}
            className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors border-b border-gray-200"
          >
            <div className="flex items-center space-x-3">
              <Server className="w-5 h-5 text-purple-500" />
              <h3 className="text-lg font-semibold text-gray-900">
                Filesystem Information
              </h3>
            </div>
            <svg
              className={`w-5 h-5 transform transition-transform ${
                expandedSection === "filesystem-info" ? "rotate-180" : ""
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

          {expandedSection === "filesystem-info" && (
            <div className="p-4">
              <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-sm font-mono">
                {diskData.filesystemInfo}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DiskPage;
