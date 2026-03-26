export interface SSHConnectionData {
  host: string;
  port?: number;
  username: string;
  password?: string;
  privateKey?: string;
}

export interface CommandResult {
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface CPUInfo {
  [key: string]: string;
}

export interface SocketEvents {
  'ssh:connect': (data: SSHConnectionData) => void;
  'ssh:execute': (data: { command: string }) => void;
  'ssh:disconnect': () => void;
  'ssh:action:cpu': () => void;
  'ssh:action:listActions': () => void;
}

export interface SocketResponses {
  'ssh:connected': { success: boolean };
  'ssh:output': CommandResult;
  'ssh:disconnected': { success: boolean };
  'ssh:error': { message: string };
  'ssh:action:cpu': CPUInfo | { error: string };
  'ssh:action:message': string[];
}
