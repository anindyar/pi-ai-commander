import { exec } from "child_process";
import https from "https";
import http from "http";

export interface IdleInfo {
  privateIP: string;
  publicIP: string;
  weather: string;
  news: string[];
  hostname: string;
  uptime: string;
  time: string;
}

// Cache for API responses
let cachedInfo: Partial<IdleInfo> = {};
let lastFetchTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

function execPromise(cmd: string): Promise<string> {
  return new Promise((resolve) => {
    exec(cmd, { timeout: 10000 }, (error, stdout) => {
      if (error) {
        resolve("");
      } else {
        resolve(stdout.trim());
      }
    });
  });
}

function httpGet(url: string): Promise<string> {
  return new Promise((resolve) => {
    const client = url.startsWith("https") ? https : http;
    const req = client.get(url, { timeout: 8000 }, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
    });
    req.on("error", () => resolve(""));
    req.on("timeout", () => {
      req.destroy();
      resolve("");
    });
  });
}

export async function getPrivateIP(): Promise<string> {
  const ip = await execPromise("hostname -I | awk '{print \}'");
  return ip || "Unknown";
}

export async function getPublicIP(): Promise<string> {
  try {
    const ip = await httpGet("https://api.ipify.org");
    return ip || "Unknown";
  } catch {
    return "Unknown";
  }
}

export async function getHostname(): Promise<string> {
  return await execPromise("hostname") || "raspberrypi";
}

export async function getUptime(): Promise<string> {
  const uptime = await execPromise("uptime -p");
  return uptime.replace("up ", "") || "Unknown";
}

export async function getWeather(city: string = "auto"): Promise<string> {
  try {
    // Using wttr.in for simple weather - format: condition temp
    const url = city === "auto" 
      ? "https://wttr.in/?format=%c+%t" 
      : `https://wttr.in/${encodeURIComponent(city)}?format=%c+%t`;
    const weather = await httpGet(url);
    if (weather && !weather.includes("Unknown") && !weather.includes("<!DOCTYPE")) {
      return weather.trim();
    }
    return "Weather unavailable";
  } catch {
    return "Weather unavailable";
  }
}

export async function getTechNews(): Promise<string[]> {
  try {
    // Using Hacker News top stories API
    const topStoriesJson = await httpGet("https://hacker-news.firebaseio.com/v0/topstories.json");
    if (!topStoriesJson) return ["News unavailable"];
    
    const topStories: number[] = JSON.parse(topStoriesJson).slice(0, 5);
    const newsPromises = topStories.map(async (id) => {
      const storyJson = await httpGet(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
      if (storyJson) {
        const story = JSON.parse(storyJson);
        // Truncate title if too long
        const title = story.title || "Untitled";
        return title.length > 60 ? title.substring(0, 57) + "..." : title;
      }
      return null;
    });
    
    const news = (await Promise.all(newsPromises)).filter(Boolean) as string[];
    return news.length > 0 ? news : ["News unavailable"];
  } catch {
    return ["News unavailable"];
  }
}

export async function getCurrentTime(): Promise<string> {
  const now = new Date();
  return now.toLocaleTimeString("en-US", { 
    hour: "2-digit", 
    minute: "2-digit",
    hour12: true 
  });
}

export async function getIdleInfo(forceRefresh = false): Promise<IdleInfo> {
  const now = Date.now();
  
  // Return cached data if available and not expired
  if (!forceRefresh && cachedInfo.privateIP && (now - lastFetchTime) < CACHE_DURATION) {
    // Only update time
    cachedInfo.time = await getCurrentTime();
    return cachedInfo as IdleInfo;
  }

  // Fetch all data in parallel
  const [privateIP, publicIP, hostname, uptime, weather, news, time] = await Promise.all([
    getPrivateIP(),
    getPublicIP(),
    getHostname(),
    getUptime(),
    getWeather(),
    getTechNews(),
    getCurrentTime(),
  ]);

  cachedInfo = { privateIP, publicIP, hostname, uptime, weather, news, time };
  lastFetchTime = now;

  return cachedInfo as IdleInfo;
}

// Display content rotation
export type IdleDisplayMode = "system" | "weather" | "news" | "time";

let currentMode: IdleDisplayMode = "system";
let currentNewsIndex = 0;

export function getNextDisplayMode(): IdleDisplayMode {
  const modes: IdleDisplayMode[] = ["time", "system", "weather", "news"];
  const currentIndex = modes.indexOf(currentMode);
  currentMode = modes[(currentIndex + 1) % modes.length];
  return currentMode;
}

export function resetDisplayMode(): void {
  currentMode = "system";
  currentNewsIndex = 0;
}

export async function getIdleDisplayText(): Promise<{ text: string; emoji: string }> {
  const info = await getIdleInfo();
  
  switch (currentMode) {
    case "time":
      return {
        emoji: "🕐",
        text: `${info.time}\n${new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`
      };
    
    case "system":
      return {
        emoji: "🖥️",
        text: `${info.hostname}\nLAN: ${info.privateIP}\nWAN: ${info.publicIP}\nUp: ${info.uptime}`
      };
    
    case "weather":
      return {
        emoji: "🌤️",
        text: `Weather\n${info.weather}`
      };
    
    case "news":
      const newsItem = info.news[currentNewsIndex % info.news.length];
      currentNewsIndex = (currentNewsIndex + 1) % info.news.length;
      return {
        emoji: "📰",
        text: `Tech News\n${newsItem}`
      };
    
    default:
      return { emoji: "😴", text: "Ready" };
  }
}

// Idle display controller
let idleInterval: NodeJS.Timeout | null = null;
let displayCallback: ((text: string, emoji: string) => void) | null = null;

export function startIdleDisplay(
  callback: (text: string, emoji: string) => void,
  intervalMs: number = 8000
): void {
  stopIdleDisplay();
  displayCallback = callback;
  resetDisplayMode();
  
  // Show first content immediately
  updateIdleDisplay();
  
  // Rotate content
  idleInterval = setInterval(() => {
    getNextDisplayMode();
    updateIdleDisplay();
  }, intervalMs);
}

async function updateIdleDisplay(): Promise<void> {
  if (!displayCallback) return;
  try {
    const { text, emoji } = await getIdleDisplayText();
    displayCallback(text, emoji);
  } catch (error) {
    console.error("Error updating idle display:", error);
  }
}

export function stopIdleDisplay(): void {
  if (idleInterval) {
    clearInterval(idleInterval);
    idleInterval = null;
  }
  displayCallback = null;
}

export function isIdleDisplayRunning(): boolean {
  return idleInterval !== null;
}
