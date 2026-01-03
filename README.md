# GraveAI - AI Chat Interface

A full-stack AI chat application with real-time streaming responses, user authentication, and chat history management.

## 🚀 Features

- **AI-Powered Chat**: Real-time streaming conversations using OpenAI's GPT-4o-mini
- **User Authentication**: Email/password and Google OAuth integration
- **Chat History**: Save, load, and manage your conversation history
- **Modern UI**: Beautiful, responsive interface built with Next.js and Tailwind CSS
- **Streaming Responses**: Experience real-time AI responses as they're generated

## 🛠️ Tech Stack

### Frontend
- **Next.js 15** (App Router)
- **React 19**
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui** components

### Backend
- **Express.js**
- **MongoDB** (Mongoose)
- **OpenAI API**
- **Passport.js** (OAuth)
- **JWT** authentication

## 📋 Prerequisites

- Node.js 18+ 
- MongoDB Atlas account (or local MongoDB)
- OpenAI API key
- Google OAuth credentials (optional, for Google sign-in)

## 🔧 Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd grave-ai
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory:

```env
PORT=3001
MONGO_URI=your-mongodb-connection-string
JWT_SECRET=your-jwt-secret-key
SESSION_SECRET=your-session-secret-key
OPENAI_API_KEY=your-openai-api-key
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
FRONTEND_URL=http://localhost:3000
```

Start the backend server:

```bash
npm start
# or for development
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env.local` file in the `frontend` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

Start the frontend development server:

```bash
npm run dev
```

### 4. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

## 📁 Project Structure

```
grave-ai/
├── backend/           # Express.js backend server
│   ├── config/        # Passport configuration
│   ├── middleware/    # Authentication middleware
│   ├── models/        # MongoDB models
│   ├── routes/        # API routes
│   └── server.js      # Server entry point
├── frontend/          # Next.js frontend application
│   ├── src/
│   │   ├── app/       # Next.js app router pages
│   │   ├── components/# React components
│   │   ├── contexts/  # React contexts
│   │   └── lib/       # Utility functions
│   └── public/        # Static assets
└── docs/              # Documentation
```

## 🔐 Authentication

The application supports two authentication methods:

1. **Email/Password**: Traditional signup and login
2. **Google OAuth**: Sign in with Google account

See `docs/GOOGLE-OAUTH-SETUP.md` for detailed OAuth setup instructions.

## 🎯 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/google` - Google OAuth initiation
- `GET /api/auth/google/callback` - Google OAuth callback

### Chat
- `GET /api/chat/chats` - Get all user chats
- `GET /api/chat/chats/:chatId` - Get specific chat
- `POST /api/chat/chats` - Create new chat
- `POST /api/chat/chats/:chatId/messages` - Send message (streaming)
- `DELETE /api/chat/chats/:chatId` - Delete chat
- `PATCH /api/chat/chats/:chatId` - Update chat title

## 🐛 Troubleshooting

### Port Conflicts
If you encounter port conflicts (especially on macOS with AirPlay), the backend is configured to run on port 3001 by default. See `docs/AIRPLAY-SOLUTION.md` for more details.

### Database Connection
Ensure your MongoDB Atlas cluster is running and your IP address is whitelisted. The server will continue running even if the database connection fails, but data won't persist.

## 📝 License

This project is open source and available under the MIT License.

## 👤 Author

Dayyan - First Project

---

Built with ❤️ using Next.js, Express.js, and OpenAI

