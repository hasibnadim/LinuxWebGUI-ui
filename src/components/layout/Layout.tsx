import { useLocation } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import { MobileMenuProvider } from "../../contexts/MobileMenuContext";
import { TerminalProvider } from "../../contexts/TerminalContext";
import { TerminalPanel } from "../terminal/TerminalPanel";

interface LayoutProps {
  children: React.ReactNode;
}

const FULL_BLEED_ROUTES = ["/file-manager"];

function LayoutInner({ children }: LayoutProps) {
  const location = useLocation();
  const fullBleed = FULL_BLEED_ROUTES.includes(location.pathname);

  return (
    <div className="h-screen bg-canvas flex flex-col overflow-hidden">
      <Header />

      <div className="flex flex-1 min-h-0 relative">
        <Sidebar />

        <main
          className={`flex-1 flex flex-col min-w-0 min-h-0 ${
            fullBleed ? "overflow-hidden" : "overflow-y-auto"
          }`}
        >
          {children}
          {!fullBleed && <Footer />}
        </main>

        <TerminalPanel />
      </div>
    </div>
  );
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <MobileMenuProvider>
      <TerminalProvider>
        <LayoutInner>{children}</LayoutInner>
      </TerminalProvider>
    </MobileMenuProvider>
  );
};

export default Layout;
