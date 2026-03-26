import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../hooks/useSocket";

const LoginPage: React.FC = () => {
  const [formData, setFormData] = useState({
    host: "localhost",
    port: 22,
    username: "",
    password: "",
    privateKey: "",
  });
  const { connectSSH, status, message } = useSocket();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (status === "connected") {
      const redirectPath = new URLSearchParams(window.location.search).get("p") || "/dashboard";
      navigate(redirectPath);
    } else {
      const formData = sessionStorage.getItem("formData");
      if (formData) {
        const parsedData = JSON.parse(formData);
        connectSSH(parsedData);
      }
    }
  }, [status, connectSSH, navigate]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); 

    try {
      connectSSH(formData);
      sessionStorage.setItem("formData", JSON.stringify(formData));
    } catch (err) {
      console.error("Connection failed:", err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6">
          LinuxWeb SSH Login
        </h1>

        {message && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-5 gap-4">
            <div className="col-span-4">
            <label
              htmlFor="host"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Host
            </label>
            <input
              type="text"
              id="host"
              name="host"
              value={formData.host}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            </div>

            <div className="col-span-1">
            <label
              htmlFor="port"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Port
            </label>
            <input
              type="number"
              id="port"
              name="port"
              value={formData.port}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              min="1"
              max="65535"
            />
          </div>
          </div>

          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Username
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="privateKey"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Private Key (optional)
            </label>
            <textarea
              id="privateKey"
              name="privateKey"
              value={formData.privateKey}
              onChange={handleChange}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Paste your private key here..."
            />
          </div>

          <button
            type="submit"
            disabled={status === 'connecting'}
            className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === 'connecting' ? "Connecting..." : "Connect"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          <p>
            Note: You can use either password or private key for authentication
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
