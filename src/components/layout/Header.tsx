import { Link } from 'react-router-dom';
import { useSocket } from '../../hooks/useSocket'; 
import { useMobileMenu } from '../../hooks/useMobileMenu';

const Header = () => {
  const { status, disconnectSSH } = useSocket();
  const { toggleMobileMenu } = useMobileMenu();

  const handleDisconnect = () => {
    disconnectSSH();
  };

  return (
    <header className="bg-white shadow-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-12">
          <div className="flex items-center space-x-4">
            {/* Mobile menu toggle */}
            <button
              onClick={toggleMobileMenu}
              className="lg:hidden px-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            
            <Link to="/dashboard" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                </svg>
              </div>
              <span className="text-xl font-semibold text-gray-800 ">LxW</span>
            </Link>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              status === 'connected' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              <span className="hidden sm:inline">{status === 'connected' ? 'Connected' : 'Disconnected'}</span>
              <span className="sm:hidden">
                {status === 'connected' ? '🟢' : '🔴'}
              </span>
            </span>
            
            {status === 'connected' && (
              <button
                onClick={handleDisconnect}
                className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors text-sm sm:text-base"
              >
                <span className="hidden sm:inline">Disconnect</span>
                <span className="sm:hidden">DC</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
