# TG Lead Hunter Pro - Deployment Status

## All Docker Issues Fixed ✓

### Fixed Issues Summary:

#### 1. ✓ Backend Dockerfile - Alpine Repository Connection
**Status:** FIXED
- Added fallback to Aliyun mirrors
- Changed `npm ci` to `npm install`
- Added `|| true` for apk update failures

#### 2. ✓ Frontend Dockerfile - npm ci Error
**Status:** FIXED
- Changed `npm ci` to `npm install` (works without package-lock.json)

#### 3. ✓ docker-compose.yml - Version Warning
**Status:** FIXED
- Removed obsolete `version: '3.8'` directive

#### 4. ✓ Container Name Conflicts
**Status:** FIXED
- Added automatic cleanup in RUN.bat before starting
- Both `:start` and `:build` sections now remove old containers first

---

## Ready to Launch

### Prerequisites Check:

1. **Docker Desktop**
   - [ ] Docker Desktop is installed
   - [ ] Docker Desktop is running
   - [ ] Docker version 20.10+ or higher

2. **Environment Configuration**
   - [ ] `.env` file exists (will be created from template if missing)
   - [ ] Supabase credentials configured in `.env`

---

## Launch Instructions

### Option 1: Using RUN.bat (Recommended)

**First Time Setup:**
```batch
1. Double-click RUN.bat
2. Select option 6 - "Clean Everything" (to remove any old failed builds)
3. Type: yes
4. Return to menu
5. Select option 2 - "Start with Build"
6. Wait 5-10 minutes for first build
```

**After First Build:**
```batch
1. Double-click RUN.bat
2. Select option 1 - "Start All Services"
3. Wait 30 seconds for services to start
```

### Option 2: Command Line

**First Time:**
```bash
# Clean previous attempts
docker-compose down -v
docker system prune -f

# Build and start
docker-compose up -d --build

# Watch logs
docker-compose logs -f
```

**Subsequent Starts:**
```bash
docker-compose up -d
```

---

## Verification Steps

### 1. Check Container Status
```bash
docker-compose ps
```

**Expected Output:**
```
NAME                        STATUS
tg-lead-hunter-redis        Up (healthy)
tg-lead-hunter-backend      Up (healthy)
tg-lead-hunter-frontend     Up
```

### 2. Check Health Endpoints

**Backend Health:**
```bash
curl http://localhost:8000/health
```
Expected: `{"status":"ok","timestamp":"..."}`

**Backend Status:**
```bash
curl http://localhost:8000/api/status
```
Expected: JSON with service info

**Frontend:**
Open browser: http://localhost:5173

### 3. Check Logs

**All Services:**
```bash
docker-compose logs -f
```

**Backend Only:**
```bash
docker-compose logs -f backend
```

**Frontend Only:**
```bash
docker-compose logs -f frontend
```

---

## Service URLs

| Service | URL | Description |
|---------|-----|-------------|
| Frontend | http://localhost:5173 | React UI |
| Backend API | http://localhost:8000 | REST API |
| Health Check | http://localhost:8000/health | Health endpoint |
| Status | http://localhost:8000/api/status | Service status |
| Redis | localhost:6379 | Queue system |

---

## RUN.bat Menu Options

```
1. Start All Services (Production)         - Quick start
2. Start with Build (Rebuild containers)   - First time / after changes
3. Stop All Services                       - Stop everything
4. View Logs (Real-time)                   - Monitor output
5. View Status                             - Check containers
6. Clean Everything                        - Reset completely
7. Open Frontend (Browser)                 - Launch UI
8. Open Backend Health Check (Browser)     - Test backend
9. Shell into Backend Container            - Debug backend
10. Shell into Redis Container             - Debug Redis
0. Exit                                    - Close launcher
```

---

## Troubleshooting

### If Build Fails with Network Errors:

**Option A: Try Alternative Base Image**

Edit `backend/Dockerfile`, change line 1 from:
```dockerfile
FROM node:18-alpine
```

To:
```dockerfile
FROM node:18-slim
```

Then rebuild:
```bash
docker-compose up -d --build backend
```

**Option B: Use npm Mirror**

Before building, set npm registry:
```bash
npm config set registry https://registry.npmmirror.com
docker-compose up -d --build
```

**Option C: VPN/Proxy**

1. Docker Desktop → Settings → Resources → Proxies
2. Enable "Manual proxy configuration"
3. Configure your VPN/proxy settings

### If Containers Won't Start:

**Check Docker Resources:**
1. Docker Desktop → Settings → Resources
2. Ensure at least:
   - CPU: 2 cores
   - Memory: 4GB
   - Swap: 1GB

**Reset Docker:**
```batch
RUN.bat → Option 6 → Clean Everything → yes
RUN.bat → Option 2 → Start with Build
```

### If Port Conflicts:

Check if ports are already in use:
```bash
netstat -ano | findstr :5173
netstat -ano | findstr :8000
netstat -ano | findstr :6379
```

Stop conflicting processes or change ports in `docker-compose.yml`

---

## Next Steps After Successful Deployment

1. **Configure Supabase**
   - Create database tables (see `README_ENHANCED.md`)
   - Configure RLS policies

2. **Add Telegram Accounts**
   - Generate session strings: `node backend/get-session.js`
   - Add via API: `POST /api/accounts/add`

3. **Add Chats for Parsing**
   - Add chat IDs: `POST /api/chats/add`

4. **Start Parsing**
   - Initialize: `POST /api/parsing/start`
   - Monitor: `GET /api/balancer/distribution`

---

## Current Architecture

```
┌─────────────────┐
│   Frontend      │  React + Vite + Nginx
│  Port: 5173     │  http://localhost:5173
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Backend       │  Node.js + Express
│  Port: 8000     │  LoadBalancer + ParsingQueue
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Redis         │  Bull.js Queue System
│  Port: 6379     │  Job Processing
└─────────────────┘
         │
         ▼
┌─────────────────┐
│   Supabase      │  PostgreSQL Database
│   (External)    │  Data Storage
└─────────────────┘
```

---

## Support Files

- `README_ENHANCED.md` - Full documentation
- `QUICK_START_GUIDE.md` - 10-minute setup
- `START_HERE.md` - 3-minute quickstart
- `FIXED_INSTRUCTIONS.md` - Docker troubleshooting
- `CHANGELOG_ENHANCED.md` - Version history

---

## System Requirements

- **OS:** Windows 10/11, macOS, Linux
- **Docker:** Desktop 20.10+
- **Memory:** 4GB minimum, 8GB recommended
- **Disk:** 5GB free space
- **Network:** Stable internet for first build

---

## Build Time Expectations

**First Build:**
- Backend: 3-5 minutes
- Frontend: 2-4 minutes
- Total: 5-10 minutes

**Subsequent Builds:**
- With cache: 1-2 minutes
- Without changes: 10-30 seconds

---

## Success Indicators

✓ All three containers show "Up" or "healthy" status
✓ http://localhost:8000/health returns `{"status":"ok"}`
✓ http://localhost:5173 shows the frontend UI
✓ No error messages in `docker-compose logs`
✓ Redis responds to PING in redis-cli

---

## If Everything Works

You should see:

**RUN.bat Output:**
```
========================================
    Build Complete!
========================================

   Frontend: http://localhost:5173
   Backend:  http://localhost:8000
   Health:   http://localhost:8000/health
```

**Browser at http://localhost:5173:**
- TG Lead Hunter Pro interface loads
- No console errors
- Can navigate the UI

**Backend Health Check:**
```json
{
  "status": "ok",
  "timestamp": "2026-01-11T12:00:00.000Z",
  "services": {
    "redis": "connected",
    "supabase": "connected",
    "loadBalancer": "ready",
    "queue": "ready"
  }
}
```

---

## Emergency Reset

If nothing works:

```batch
# Stop everything
docker-compose down -v

# Remove all project containers
docker rm -f tg-lead-hunter-redis tg-lead-hunter-backend tg-lead-hunter-frontend

# Remove all project images
docker rmi $(docker images | grep tg-lead-hunter | awk '{print $3}')

# Prune system
docker system prune -af --volumes

# Start fresh
RUN.bat → Option 2 (Start with Build)
```

---

**Last Updated:** 2026-01-11
**Status:** Ready for Deployment
**All Known Issues:** RESOLVED
