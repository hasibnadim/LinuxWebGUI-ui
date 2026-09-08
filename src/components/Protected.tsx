import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useSocket } from "../hooks/useSocket";
import Layout from "./layout/Layout";

const Protected = ({ children }: { children: React.ReactNode }) => {
  const { status } = useSocket();
  const pathname = window.location.pathname;

  if (status === "connecting") {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto" />
          <p className="mt-3 text-sm text-muted">Connecting to server…</p>
        </div>
      </div>
    );
  }

  if (status === "disconnected" || status === "error" || status === null) {
    return (
      <Navigate to={"/connect?p=" + encodeURIComponent(pathname)} replace />
    );
  }

  return <Layout>{children}</Layout>;
};

export default Protected;
