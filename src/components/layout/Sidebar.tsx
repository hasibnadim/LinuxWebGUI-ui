import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { useMobileMenu } from "../../hooks/useMobileMenu";
import {
  LayoutDashboard,
  Cpu,
  MemoryStick,
  HardDrive,
  FolderOpen,
  Package,
  Database,
  Network,
  Hexagon,
  Circle,
} from "lucide-react";

interface MenuItem {
  path?: string;
  icon?: React.ReactNode;
  label: string;
  disabled?: boolean;
  children?: MenuItem[];
}

const menuItems: MenuItem[] = [
  {
    path: "/dashboard",
    icon: <LayoutDashboard />,
    label: "Dashboard",
  },
  {
    label: "File Manager",
    icon: <FolderOpen />,
    path: "/file-manager",
    disabled: true,
  },
  {
    label: "Applications",
    icon: <Package />,
    children: [
      {
        label: "Database",
        path: "/apps/database",
        icon: <Database />,
        disabled: true,
      },
      {
        label: "Nginx",
        path: "/apps/nginx",
        icon: <Network />,
        disabled: true,
      },      
      {
        label: "Node.js",
        path: "/apps/nodejs",
        icon: <Hexagon />,
        disabled: true,
      },
      {
        label: "ASP.NET Core",
        path: "/apps/dotnet",
        icon: <Circle />,
        disabled: true,
      },
    ],
  },
  {
    label: "Network & Security",
    icon: (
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
          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
        />
      </svg>
    ),
    children: [
      {
        path: "/network",
        icon: (
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"
            />
          </svg>
        ),
        label: "Network Status",
        disabled: true,
      },
      {
        path: "/firewall",
        icon: (
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
        ),
        label: "Firewall",
        disabled: true,
      },
    ],
  },
  {
    label: "System Info",
    icon: <Cpu />,
    children: [
      {
        path: "/cpu",
        icon: <Cpu />,
        label: "Processor",
      },
      {
        path: "/memory",
        icon: <MemoryStick />,
        label: "Memory",
      },
      {
        path: "/disk",
        icon: <HardDrive />,
        label: "Disk Space",
      },
    ],
  },
  {
    label: "Monitoring & Logs",
    icon: (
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
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    children: [
      {
        path: "/logs",
        icon: (
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        ),
        label: "System Logs",
        disabled: true,
      },
      {
        path: "/performance",
        icon: (
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
        ),
        label: "Performance Metrics",
        disabled: true,
      },
    ],
  },
];
const Sidebar = () => {
  const location = useLocation();
  const { isMobileMenuOpen, closeMobileMenu } = useMobileMenu();
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set());

  const toggleMenu = (menuLabel: string) => {
    const newExpanded = new Set(expandedMenus);
    if (newExpanded.has(menuLabel)) {
      newExpanded.delete(menuLabel);
    } else {
      newExpanded.add(menuLabel);
    }
    setExpandedMenus(newExpanded);
  };

  const isMenuExpanded = (menuLabel: string) => expandedMenus.has(menuLabel);

  const isItemActive = (item: MenuItem): boolean => {
    if (item.path) {
      return location.pathname === item.path;
    }
    if (item.children) {
      return item.children.some(
        (child) => child.path && location.pathname === child.path,
      );
    }
    return false;
  };

  const renderMenuItem = (item: MenuItem, level: number = 0) => {
    const isActive = isItemActive(item);
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = isMenuExpanded(item.label);

    if (hasChildren) {
      return (
        <div key={item.label} className="space-y-1">
          <button
            onClick={() => toggleMenu(item.label)}
            className={`w-full flex items-center justify-between p-2 rounded-lg transition-colors ${
              isActive
                ? "bg-blue-100 text-blue-700"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            }`}
          >
            <div className="flex items-center space-x-3">
              {item.icon}
              <span className="font-medium text-sm">{item.label}</span>
            </div>
            <svg
              className={`w-4 h-4 transform transition-transform ${
                isExpanded ? "rotate-90" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>

          {isExpanded && item.children && (
            <div className="ml-4 space-y-1">
              {item.children.map((child) => renderMenuItem(child, level + 1))}
            </div>
          )}
        </div>
      );
    }

    return (
      <li key={item.path || item.label}>
        <Link
          to={item.path || "#"}
          className={`flex items-center space-x-3 px-2 py-2 rounded-lg transition-colors ${
            item.disabled
              ? "text-gray-400 cursor-not-allowed"
              : isActive
                ? "bg-blue-100 text-blue-700"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          }`}
          style={{ paddingLeft: `${level * 12 + 12}px` }}
          onClick={(e) => {
            if (item.disabled) {
              e.preventDefault();
            } else {
              closeMobileMenu();
            }
          }}
        >
          {item.icon}
          <span className="font-medium text-sm">{item.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black bg-opacity-50"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky inset-y-0 left-0 z-50 w-64 bg-gray-50 border-r border-gray-200 transform transition-transform duration-300 ease-in-out\
        ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}\
        ${isMobileMenuOpen ? "top-16" : "top-0"}
      `}
      >
        <nav className="p-2 h-full overflow-y-auto">
          {/* Mobile close button */}
          <div className="lg:hidden mb-4">
            <button
              onClick={closeMobileMenu}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span className="font-medium">Close</span>
            </button>
          </div>

          <ul className="space-y-2 h-[calc(100vh-136px)] lg:h-[calc(100vh-81px)] overflow-y-auto">
            {menuItems.map((item) => renderMenuItem(item))}
          </ul>
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
