#!/bin/bash

# disable graphical interface
sudo systemctl set-default multi-user.target

echo "Setting up the chatbot service..."

sudo bash -c 'cat > /etc/systemd/system/chatbot.service <<SERVICEEOF
[Unit]
Description=Chatbot Service
After=network.target

[Service]
User=root
WorkingDirectory=/root/whisplay-ai-chatbot
Environment="PATH=/root/.nvm/versions/node/v20.19.6/bin:/usr/local/bin:/usr/bin:/bin"
Environment="NVM_DIR=/root/.nvm"
ExecStart=/bin/bash /root/whisplay-ai-chatbot/run_chatbot.sh
StandardOutput=append:/root/whisplay-ai-chatbot/chatbot.log
StandardError=append:/root/whisplay-ai-chatbot/chatbot.log
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
SERVICEEOF'

sudo systemctl daemon-reload
sudo systemctl enable chatbot.service
sudo systemctl start chatbot.service
