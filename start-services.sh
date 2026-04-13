#!/bin/bash
# Start chat service
cd /home/z/my-project/mini-services/testguard-chat
while true; do
  bun --hot index.ts 2>&1 | tee /tmp/chat.log
  echo "Chat service crashed, restarting in 3s..."
  sleep 3
done &

# Start dev server  
cd /home/z/my-project
while true; do
  bun run dev 2>&1 | tee /tmp/dev.log
  echo "Dev server crashed, restarting in 3s..."
  sleep 3
done &
echo "Services started"
