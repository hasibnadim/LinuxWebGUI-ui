import { createContext, useContext } from "react";
import { Socket } from "socket.io-client";

interface SocketContextType {
  socket: React.RefObject<Socket>;
  status: "connecting" | "connected" | "disconnected" | "error" | null;
  message: string | null;
  connectSSH: (data: {
    host: string;
    port: number;
    username: string;
    password: string;
    privateKey: string;
  }) => void;
  action: (action: string, params?: Record<string, unknown>) => void;
  disconnectSSH: () => void;
}
export const SocketContext = createContext<SocketContextType | undefined>(undefined);
export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
};
