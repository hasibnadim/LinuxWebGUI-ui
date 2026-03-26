# LinuxWeb UI

React frontend for LinuxWeb GUI with SSH management capabilities.

## Features

- SSH connection management
- Real-time system monitoring via Socket.IO
- CPU information display
- Modern UI with Tailwind CSS
- TypeScript support

## Prerequisites

Make sure the LinuxWeb API server is running on `http://localhost:3000` before starting the UI.

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Project Structure

```
src/
├── components/          # Reusable components
├── contexts/           # React contexts (Socket context)
├── pages/              # Page components
│   ├── LoginPage.tsx   # SSH login page
│   ├── DashboardPage.tsx # Main dashboard
│   └── CpuPage.tsx     # CPU information page
├── types/              # TypeScript type definitions
├── hooks/              # Custom React hooks
└── App.tsx             # Main app with routing
```

## Socket.IO Events

### Client to Server
- `ssh:connect` - Connect to SSH server
- `ssh:execute` - Execute command
- `ssh:disconnect` - Disconnect from SSH server
- `ssh:action:cpu` - Get CPU information
- `ssh:action:listActions` - List available actions

### Server to Client
- `ssh:connected` - Connection successful
- `ssh:output` - Command execution result
- `ssh:disconnected` - Disconnection successful
- `ssh:error` - Error occurred
- `ssh:action:cpu` - CPU information
- `ssh:action:message` - Available actions list

## Usage

1. Start the API server: `npm run dev` (in LinuxWeb-api directory)
2. Start the UI server: `npm run dev` (in LinuxWeb-ui directory)
3. Open browser to `http://localhost:5173`
4. Enter SSH credentials to connect
5. Navigate to dashboard and access system information

## Technologies Used

- React 19
- TypeScript
- Tailwind CSS
- Socket.IO Client
- React Router DOM
- Vite
