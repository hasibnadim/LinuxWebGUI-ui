import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { SocketProvider } from './contexts/SocketContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage'; 
import CpuPage from './pages/system/CpuPage';
import MemoryPage from './pages/system/MemoryPage';
import DiskPage from './pages/system/DiskPage';
import './App.css';
import LandingPage from './pages/LandingPage';
import Protected from './components/Protected';

const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />
  },
  {
    path: '/connect',
    element: <LoginPage />
  },
  {
    path: '/dashboard',
    element: <Protected><DashboardPage /></Protected>
  },
  {
    path: '/cpu',
    element: <Protected><CpuPage /></Protected>
  },
  {
    path: '/memory',
    element: <Protected><MemoryPage /></Protected>
  },
  {
    path: '/disk',
    element: <Protected><DiskPage /></Protected>
  }
])

function App() {
  return (
    <SocketProvider>
      <RouterProvider router={router} />
    </SocketProvider>
  );
}

export default App;
