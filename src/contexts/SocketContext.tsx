import React, { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { SocketContext } from "../hooks/useSocket";
 
export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const socket = useRef<Socket>(io(import.meta.env.VITE_SOCKET_URL));
  const [status, setStatus] = useState<
    "connecting" | "connected" | "disconnected" | "error" | null
  >(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => { 
    if (!socket.current) return;
    socket.current.on("ssh:connected", () => { 
      setStatus("connected");
      setMessage(null);
    });

    socket.current.on("ssh:disconnected", () => {
      setStatus("disconnected");
      setMessage(null);
    });

    socket.current.on("ssh:error", (data: { message: string }) => {
      setStatus("error");
      setMessage(data.message);
    });

    return () => {
      socket.current.close();
    };
  }, []);

  const connectSSH = (data: {
    host: string;
    port: number;
    username: string;
    password: string;
    privateKey: string;
  }) => {
    setStatus("connecting");
    setMessage(null);
    socket.current.emit("ssh:connect", data);
  };

  const action = (action: string, params?: Record<string, string>) => {
    socket.current.emit(action, params);
    
  };

  const disconnectSSH = () => {
    socket.current.emit("ssh:disconnect");
    sessionStorage.removeItem("formData");
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        status,
        message,
        connectSSH,
        action,
        disconnectSSH,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};
