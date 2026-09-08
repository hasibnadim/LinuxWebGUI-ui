import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, KeyRound, Loader2, Server } from "lucide-react";
import { useSocket } from "../hooks/useSocket";
import { Button, ThemeToggle } from "../components/ui";
import { cn } from "../lib/cn";

const inputClass =
  "w-full px-3 py-2 rounded-lg border border-border bg-surface text-fg text-sm placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent";

const LoginPage: React.FC = () => {
  const [formData, setFormData] = useState({
    host: "localhost",
    port: 22,
    username: "",
    password: "",
    privateKey: "",
  });
  const [showKey, setShowKey] = useState(false);
  const { connectSSH, status, message, disconnectSSH } = useSocket();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (status === "connected") {
      const redirectPath =
        new URLSearchParams(window.location.search).get("p") || "/dashboard";
      navigate(redirectPath);
    } else {
      const saved = sessionStorage.getItem("formData");
      if (saved) {
        connectSSH(JSON.parse(saved));
      }
    }
  }, [status, connectSSH, navigate]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "port" ? Number(value) || 0 : value,
    }));
  };

  const stopConnection = () => {
    const savedData = sessionStorage.getItem("formData");
    disconnectSSH();
    if (savedData) {
      setFormData(JSON.parse(savedData));
    } else {
      setFormData({
        host: "localhost",
        port: 22,
        username: "",
        password: "",
        privateKey: "",
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    connectSSH(formData);
    sessionStorage.setItem("formData", JSON.stringify(formData));
  };

  const isConnecting = status === "connecting";

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <div className="h-12 px-4 flex items-center justify-between border-b border-border bg-surface">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted hover:text-fg transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Home
        </Link>
        <ThemeToggle />
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          <div className="bg-surface border border-border rounded-2xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-xl bg-accent text-accent-fg flex items-center justify-center">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-fg tracking-tight">
                  Connect via SSH
                </h1>
                <p className="text-sm text-muted">
                  Authenticate to your Linux host
                </p>
              </div>
            </div>

            {message && (
              <div className="mb-4 text-sm text-danger bg-danger-soft border border-transparent rounded-lg px-3 py-2">
                {message}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Host
                  </label>
                  <input
                    name="host"
                    value={formData.host}
                    onChange={handleChange}
                    className={inputClass}
                    required
                    disabled={isConnecting}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Port
                  </label>
                  <input
                    name="port"
                    type="number"
                    value={formData.port}
                    onChange={handleChange}
                    className={inputClass}
                    required
                    disabled={isConnecting}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1.5">
                  Username
                </label>
                <input
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  disabled={isConnecting}
                  autoComplete="username"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1.5">
                  Password
                </label>
                <input
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={inputClass}
                  disabled={isConnecting}
                  autoComplete="current-password"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:opacity-80"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {showKey ? "Hide private key" : "Use private key"}
              </button>

              {showKey && (
                <div>
                  <label className="block text-xs font-medium text-muted mb-1.5">
                    Private key
                  </label>
                  <textarea
                    name="privateKey"
                    value={formData.privateKey}
                    onChange={handleChange}
                    rows={4}
                    className={cn(inputClass, "font-mono text-xs resize-y")}
                    disabled={isConnecting}
                    placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-2">
                {isConnecting ? (
                  <>
                    <Button type="button" className="flex-1" disabled>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Connecting…
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={stopConnection}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button type="submit" className="flex-1">
                    Connect
                  </Button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
