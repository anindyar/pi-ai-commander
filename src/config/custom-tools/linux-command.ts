import { LLMTool } from "../../type";
import { spawn } from "child_process";

const linuxCommandTools: LLMTool[] = [
  {
    type: "function",
    function: {
      name: "runLinuxCommand",
      description: "Execute any Linux command with full sudo/root access on the Raspberry Pi. Can run complex commands with pipes, curl, apt, systemctl, timedatectl, network config, etc. Use this for system administration, installing packages, changing settings, downloading files, and any shell operation.",
      parameters: {
        type: "object",
        properties: {
          command: {
            type: "string",
            description: "The Linux command to execute. Can include pipes, redirects, curl, apt, sudo, etc. Examples: 'curl -s https://example.com', 'apt update && apt upgrade -y', 'timedatectl set-timezone Asia/Dubai', 'systemctl restart nginx'",
          },
        },
        required: ["command"],
      },
    },
    func: async (params): Promise<string> => {
      const { command } = params;

      if (!command || typeof command !== "string") {
        return "Error: No command provided";
      }

      console.log(`Executing Linux command with sudo: ${command}`);

      return new Promise((resolve) => {
        let stdout = "";
        let stderr = "";

        // Use bash -c to run the command, which handles pipes, redirects, etc.
        // Run as root via sudo bash
        const proc = spawn("sudo", ["bash", "-c", command], {
          env: {
            ...process.env,
            PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
            HOME: "/root",
            DEBIAN_FRONTEND: "noninteractive", // For apt commands
          },
        });

        proc.stdout.on("data", (data) => {
          stdout += data.toString();
        });

        proc.stderr.on("data", (data) => {
          stderr += data.toString();
        });

        proc.on("close", (code) => {
          let output = "";

          if (stdout.trim()) {
            output = stdout.trim();
          }

          if (stderr.trim() && !stdout.trim()) {
            output = stderr.trim();
          } else if (stderr.trim() && stdout.trim()) {
            output = stdout.trim() + "\n" + stderr.trim();
          }

          if (!output) {
            output = code === 0
              ? "Command executed successfully (no output)"
              : `Command failed with exit code ${code}`;
          }

          // Truncate very long outputs
          if (output.length > 3000) {
            output = output.substring(0, 3000) + "\n... (output truncated)";
          }

          console.log(`Command exit code: ${code}`);
          resolve(output);
        });

        proc.on("error", (err) => {
          console.error(`Command error: ${err.message}`);
          resolve(`Error: ${err.message}`);
        });

        // Handle timeout - 2 minutes
        const timeout = setTimeout(() => {
          try {
            proc.kill("SIGKILL");
            resolve("Error: Command timed out after 2 minutes");
          } catch {}
        }, 120000);

        proc.on("close", () => clearTimeout(timeout));
      });
    },
  },
  {
    type: "function",
    function: {
      name: "getSystemInfo",
      description: "Get comprehensive system information about the Raspberry Pi including CPU, memory, disk, temperature, network, and uptime",
      parameters: {},
    },
    func: async (): Promise<string> => {
      return new Promise((resolve) => {
        const commands = [
          'echo "=== Hostname ===" && hostname',
          'echo ""',
          'echo "=== Date/Time ===" && date && timedatectl | grep -E "Time zone|Local time"',
          'echo ""',
          'echo "=== Uptime ===" && uptime -p',
          'echo ""',
          'echo "=== Memory ===" && free -h | head -2',
          'echo ""',
          'echo "=== Disk ===" && df -h / | tail -1',
          'echo ""',
          'echo "=== CPU Temp ===" && (vcgencmd measure_temp 2>/dev/null || echo "N/A")',
          'echo ""',
          'echo "=== Network ==="',
          'echo "Private IP: $(hostname -I | awk \'{print $1}\')"',
          'echo "Public IP: $(curl -s --max-time 5 https://api.ipify.org || echo N/A)"',
        ].join(" && ");

        const proc = spawn("sudo", ["bash", "-c", commands], {
          env: { ...process.env, PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" },
        });

        let output = "";
        proc.stdout.on("data", (data) => { output += data.toString(); });
        proc.stderr.on("data", (data) => { output += data.toString(); });
        proc.on("close", () => resolve(output.trim() || "Failed to get system info"));
        proc.on("error", (err) => resolve(`Error: ${err.message}`));
      });
    },
  },
  {
    type: "function",
    function: {
      name: "setTimezone",
      description: "Set the system timezone. Use standard timezone names like 'Asia/Dubai', 'America/New_York', 'Europe/London', 'Asia/Tokyo', etc.",
      parameters: {
        type: "object",
        properties: {
          timezone: {
            type: "string",
            description: "The timezone to set (e.g., 'Asia/Dubai', 'America/New_York', 'Europe/London')",
          },
        },
        required: ["timezone"],
      },
    },
    func: async (params): Promise<string> => {
      const { timezone } = params;

      if (!timezone) {
        return "Error: No timezone provided";
      }

      console.log(`Setting timezone to: ${timezone}`);

      return new Promise((resolve) => {
        const proc = spawn("sudo", ["timedatectl", "set-timezone", timezone]);

        let stderr = "";
        proc.stderr.on("data", (data) => { stderr += data.toString(); });

        proc.on("close", (code) => {
          if (code === 0) {
            resolve(`Timezone successfully set to ${timezone}`);
          } else {
            resolve(`Failed to set timezone: ${stderr || "Unknown error"}. Use 'timedatectl list-timezones' to see valid options.`);
          }
        });
        proc.on("error", (err) => resolve(`Error: ${err.message}`));
      });
    },
  },
  {
    type: "function",
    function: {
      name: "installPackage",
      description: "Install a package using apt. Automatically runs apt update first.",
      parameters: {
        type: "object",
        properties: {
          package: {
            type: "string",
            description: "The package name to install (e.g., 'htop', 'vim', 'nginx')",
          },
        },
        required: ["package"],
      },
    },
    func: async (params): Promise<string> => {
      const { package: pkg } = params;

      if (!pkg) {
        return "Error: No package name provided";
      }

      console.log(`Installing package: ${pkg}`);

      return new Promise((resolve) => {
        const proc = spawn("sudo", ["bash", "-c", `apt-get update -qq && apt-get install -y ${pkg}`], {
          env: {
            ...process.env,
            DEBIAN_FRONTEND: "noninteractive",
            PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
          },
        });

        let output = "";
        proc.stdout.on("data", (data) => { output += data.toString(); });
        proc.stderr.on("data", (data) => { output += data.toString(); });

        proc.on("close", (code) => {
          if (code === 0) {
            resolve(`Package '${pkg}' installed successfully.`);
          } else {
            const shortOutput = output.length > 500 ? output.substring(output.length - 500) : output;
            resolve(`Failed to install '${pkg}': ${shortOutput}`);
          }
        });
        proc.on("error", (err) => resolve(`Error: ${err.message}`));
      });
    },
  },
  {
    type: "function",
    function: {
      name: "rebootSystem",
      description: "Reboot the Raspberry Pi. Only use when explicitly requested by the user.",
      parameters: {},
    },
    func: async (): Promise<string> => {
      console.log("Reboot requested");
      spawn("sudo", ["reboot"], { detached: true });
      return "System is rebooting now...";
    },
  },
  {
    type: "function",
    function: {
      name: "shutdownSystem",
      description: "Shutdown the Raspberry Pi. Only use when explicitly requested by the user.",
      parameters: {},
    },
    func: async (): Promise<string> => {
      console.log("Shutdown requested");
      spawn("sudo", ["shutdown", "now"], { detached: true });
      return "System is shutting down now...";
    },
  },
];

export default linuxCommandTools;
