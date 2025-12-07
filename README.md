# Pi AI Commander

<img src="https://docs.pisugar.com/img/whisplay_logo@4x-8.png" alt="Pi AI Commander" width="200" />

A voice-controlled AI assistant for Raspberry Pi with **full Linux command execution capabilities**. Talk to your Pi, and it can execute any system command, manage services, install packages, configure settings, and more - all through natural voice conversation.

**Based on [Whisplay-AI-Chatbot](https://github.com/PiSugar/whisplay-ai-chatbot) by PiSugar**

## Key Features

### Voice-Controlled System Administration
- **Full sudo/root access** - Execute any Linux command through voice
- **Complex command support** - Pipes, redirects, curl, apt, systemctl, and more
- **Package management** - Install/remove packages via voice ("install htop")
- **System configuration** - Change timezone, network settings, etc.
- **Service control** - Start/stop/restart system services

### Smart Idle Display
When not in use, the display rotates through useful information:
- **System Info** - Hostname, LAN IP, WAN IP, uptime
- **Weather** - Current weather conditions (auto-detected location)
- **Tech News** - Top headlines from Hacker News
- **Time/Date** - Current time and date

### AI Capabilities
- Natural language conversation with GPT-4, Gemini, Grok, or local LLMs
- Image generation (OpenAI DALL-E, Gemini, Volcengine)
- Voice recognition (OpenAI Whisper, Gemini, local Vosk/Whisper)
- Text-to-speech (OpenAI, Gemini, Piper for offline)
- Camera support for vision tasks

## Available Voice Commands

### Linux Command Execution
| Command | Description |
|---------|-------------|
| `runLinuxCommand` | Execute any Linux command with full sudo access |
| `getSystemInfo` | Get comprehensive system information |
| `setTimezone` | Set system timezone (e.g., "Set timezone to Asia/Dubai") |
| `installPackage` | Install apt packages (e.g., "Install nginx") |
| `rebootSystem` | Reboot the Raspberry Pi |
| `shutdownSystem` | Shutdown the Raspberry Pi |

### Audio Control
| Command | Description |
|---------|-------------|
| `setVolume` | Set volume to specific level (0-100) |
| `increaseVolume` | Increase volume by 10% |
| `decreaseVolume` | Decrease volume by 10% |

### Example Voice Interactions
- "What's my IP address?"
- "Set the timezone to America/New_York"
- "Install htop"
- "Run apt update and upgrade"
- "Check disk space"
- "Show me the system status"
- "Restart the nginx service"
- "Download a file from this URL using curl"
- "Set volume to 50 percent"
- "What's the weather like?"

## Hardware

- Raspberry Pi Zero 2W (or RPi 5 with 8GB RAM for offline builds)
- PiSugar Whisplay HAT (LCD screen, speaker, microphone)
- PiSugar 3 1200mAh battery (optional)

## Installation

### Prerequisites
Install the audio drivers for the Whisplay HAT from the [Whisplay HAT repository](https://github.com/PiSugar/whisplay).

### Setup Steps

1. Clone the repository:
   ```bash
   git clone https://github.com/anindyar/pi-ai-commander.git
   cd pi-ai-commander
   ```

2. Install dependencies:
   ```bash
   bash install_dependencies.sh
   source ~/.bashrc
   ```

3. Create and configure `.env` file:
   ```bash
   cp .env.template .env
   nano .env  # Edit with your API keys
   ```

4. Build the project:
   ```bash
   bash build.sh
   ```

5. Start the chatbot:
   ```bash
   bash run_chatbot.sh
   ```

6. (Optional) Enable auto-start on boot:
   ```bash
   sudo bash startup.sh
   ```
   Note: This disables the graphical interface for headless operation.

## Configuration

### Environment Variables
Edit the `.env` file to configure:
- `LLM_SERVER` - Choose: openai, gemini, grok, ollama
- `ASR_SERVER` - Voice recognition: openai, gemini, vosk, whisper
- `TTS_SERVER` - Text-to-speech: openai, gemini, piper
- API keys for your chosen services

### Custom Tools
Add your own tools in `src/config/custom-tools/`. See `template.ts` for examples.

### Idle Display Settings
Modify `src/utils/idle-display.ts` to:
- Change rotation interval (default: 8 seconds)
- Set specific weather location
- Add/remove display modes
- Adjust cache duration (default: 5 minutes)

## Project Structure

```
pi-ai-commander/
├── src/
│   ├── config/
│   │   ├── custom-tools/       # Custom LLM tools
│   │   │   ├── linux-command.ts  # Linux command execution
│   │   │   └── template.ts       # Tool template
│   │   └── llm-tools.ts        # Built-in tools (volume, etc.)
│   ├── core/
│   │   └── ChatFlow.ts         # Main conversation flow
│   ├── device/
│   │   ├── audio.ts            # Audio recording/playback
│   │   └── display.ts          # Display control
│   ├── utils/
│   │   └── idle-display.ts     # Idle screen information
│   └── cloud-api/              # API integrations
├── python/                     # Python display renderer
├── startup.sh                  # Boot service setup
└── run_chatbot.sh             # Main startup script
```

## Logs and Debugging

View real-time logs:
```bash
tail -f chatbot.log
```

Check service status:
```bash
systemctl status chatbot.service
```

## Pre-built Images

Find pre-built SD card images in the [project wiki](https://github.com/PiSugar/whisplay-ai-chatbot/wiki).

## Enclosures

- [Whisplay Case for Pi Zero 2](https://github.com/PiSugar/suit-cases/tree/main/pisugar3-whisplay-chatbot)
- [Whisplay Case for Pi 5](https://github.com/PiSugar/suit-cases/tree/main/pi5-whisplay-chatbot)

## Security Notice

This project grants the AI assistant full root access to execute Linux commands. Use responsibly and be aware that voice commands can trigger system-level operations.

## Credits

- Original project: [Whisplay-AI-Chatbot](https://github.com/PiSugar/whisplay-ai-chatbot) by [PiSugar](https://github.com/PiSugar)
- Hardware: [PiSugar Whisplay HAT](https://github.com/PiSugar/whisplay)

## License

[GPL-3.0](LICENSE)
