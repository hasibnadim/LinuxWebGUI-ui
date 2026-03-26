import React from "react";
import Header from "./Header";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import { MobileMenuProvider } from "../../contexts/MobileMenuContext";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <MobileMenuProvider>
      <div className="min-h-screen bg-gray-100 flex flex-col">
        <Header />

        <div className="flex flex-1 relative">
          <Sidebar />

          <main className="flex-1 flex flex-col overflow-y-auto h-[calc(100vh-49px)]">
            {children}
            <Footer />
          </main>
        </div>
      </div>
    </MobileMenuProvider>
  );
};

export default Layout;
