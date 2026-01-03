# 🔐 Google OAuth Setup Guide

## Quick Setup (5 minutes)

### 1. Go to Google Cloud Console
Visit: https://console.cloud.google.com/

### 2. Create or Select a Project
- Click "Select a project" at the top
- Create a new project or use existing one
- Name it something like "GraveAI Auth"

### 3. Enable Google+ API
- Go to "APIs & Services" > "Library"
- Search for "Google+ API"
- Click "Enable"

### 4. Create OAuth 2.0 Credentials
- Go to "APIs & Services" > "Credentials"
- Click "Create Credentials" > "OAuth 2.0 Client ID"
- Choose "Web application"
- Name it "GraveAI Web Client"

### 5. Configure Authorized URIs
Add these URIs:
- **Authorized JavaScript origins:** `http://localhost:3000`
- **Authorized redirect URIs:** `http://localhost:5001/api/auth/google/callback`

### 6. Copy Your Credentials
After creating, copy:
- **Client ID** (looks like: `1234567890-abcdef.apps.googleusercontent.com`)
- **Client Secret** (looks like: `GOCSPX-AbCdEf123456`)

### 7. Update Your .env File
Replace in `/backend/.env`:
```env
GOOGLE_CLIENT_ID=your_actual_client_id_here
GOOGLE_CLIENT_SECRET=your_actual_client_secret_here
```

### 8. Restart Your Server
```bash
cd backend
npm run dev
```

## Testing Google OAuth

1. **Start both servers:**
   ```bash
   # Terminal 1 - Backend
   cd backend && npm run dev
   
   # Terminal 2 - Frontend  
   cd frontend && npm run dev
   ```

2. **Visit:** http://localhost:3000/autentication/login

3. **Click:** "Continue with Google"

4. **Should redirect to Google** for authentication

## Troubleshooting

### "OAuth client not configured"
- Double-check your Client ID and Secret in `.env`
- Make sure there are no extra spaces
- Restart the backend server after changes

### "Redirect URI mismatch"
- Ensure the redirect URI in Google Console exactly matches:
  `http://localhost:5001/api/auth/google/callback`

### "API not enabled"
- Enable the Google+ API in Google Cloud Console
- Wait a few minutes for changes to propagate

## Production Setup

For production, update these values:
- **Frontend URL:** `https://yourdomain.com`
- **Callback URL:** `https://yourdomain.com/api/auth/google/callback`
- Add production URLs to Google Console

---

✅ **Once set up, Google OAuth will work seamlessly with email/password auth!**
