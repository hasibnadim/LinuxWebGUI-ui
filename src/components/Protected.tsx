import React from "react";
import { useSocket } from "../hooks/useSocket";
import { Navigate } from "react-router-dom";
import Layout from "./layout/Layout";

const Protected = ({ children }: { children: React.ReactNode }) => {
  const { status } = useSocket();
  const pathname = window.location.pathname;

  if (status === "connecting") {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="mt-2 text-gray-600">Connecting to server...</p>
        </div>
      </div>
    );
  } else if (
    status === "disconnected" ||
    status === "error" ||
    status === null
  ) {
    return <Navigate to={"/connect?p=" + encodeURIComponent(pathname)} replace />;
  }

  return <Layout>{children}</Layout>;
};

export default Protected;
