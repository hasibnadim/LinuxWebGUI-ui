import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { SocketProvider } from "./contexts/SocketContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import CpuPage from "./pages/system/CpuPage";
import MemoryPage from "./pages/system/MemoryPage";
import DiskPage from "./pages/system/DiskPage";
import LandingPage from "./pages/LandingPage";
import Protected from "./components/Protected";
import PortsPage from "./pages/network/PortsPage";
import SSLPage from "./pages/network/SSLPage";
import NetworksPage from "./pages/network/NetworksPage";
import WebServersPage from "./pages/apps/WebServersPage";
import RuntimePage from "./pages/apps/RuntimePage";
import DockerPage from "./pages/apps/DockerPage";
import DatabasePage from "./pages/apps/DatabasePage";
import FileManagerPage from "./pages/filemanager";

const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/connect", element: <LoginPage /> },
  {
    path: "/dashboard",
    element: (
      <Protected>
        <DashboardPage />
      </Protected>
    ),
  },
  {
    path: "/file-manager",
    element: (
      <Protected>
        <FileManagerPage />
      </Protected>
    ),
  },
  {
    path: "/networks",
    element: (
      <Protected>
        <NetworksPage />
      </Protected>
    ),
  },
  {
    path: "/ports",
    element: (
      <Protected>
        <PortsPage />
      </Protected>
    ),
  },
  {
    path: "/ssl-tls",
    element: (
      <Protected>
        <SSLPage />
      </Protected>
    ),
  },
  {
    path: "/cpu",
    element: (
      <Protected>
        <CpuPage />
      </Protected>
    ),
  },
  {
    path: "/memory",
    element: (
      <Protected>
        <MemoryPage />
      </Protected>
    ),
  },
  {
    path: "/disk",
    element: (
      <Protected>
        <DiskPage />
      </Protected>
    ),
  },
  {
    path: "/apps/webservers",
    element: (
      <Protected>
        <WebServersPage />
      </Protected>
    ),
  },
  {
    path: "/apps/runtime",
    element: (
      <Protected>
        <RuntimePage />
      </Protected>
    ),
  },
  {
    path: "/apps/docker",
    element: (
      <Protected>
        <DockerPage />
      </Protected>
    ),
  },
  {
    path: "/apps/database",
    element: (
      <Protected>
        <DatabasePage />
      </Protected>
    ),
  },
]);

function App() {
  return (
    <ThemeProvider>
      <SocketProvider>
        <RouterProvider router={router} />
      </SocketProvider>
    </ThemeProvider>
  );
}

export default App;
