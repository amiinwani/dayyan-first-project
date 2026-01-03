# 🍎 Permanent AirPlay Port 5000 Solution

## The Issue
macOS AirPlay service automatically uses port 5000 and keeps restarting when killed.

## ✅ **Permanent Solution: Disable AirPlay Receiver**

### Method 1: System Preferences (Recommended)
1. **Open System Preferences** (or System Settings on macOS Ventura+)
2. **Go to Sharing**
3. **Uncheck "AirPlay Receiver"**
4. **Port 5000 is now free permanently!**

### Method 2: Terminal Command
```bash
sudo launchctl unload -w /System/Library/LaunchDaemons/com.apple.AirPlayXPCHelper.plist
```

### Method 3: Alternative Backend Port (Quick Fix)
If you don't want to disable AirPlay, use port 5001:
```bash
# Change .env file
PORT=5001

# Update frontend API URL
API_BASE_URL = 'http://localhost:5001/api'
```

## 🎯 **Recommended Action**

**Option A: Disable AirPlay (Best)**
- Permanently frees port 5000
- No more conflicts
- Backend works on intended port 5000

**Option B: Use Port 5001**
- Keep AirPlay enabled
- Backend uses 5001
- Frontend uses 3000
- Simple configuration change
