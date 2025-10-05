# Messaging App

A real-time messaging application built with Angular frontend and Node.js backend.

## Features

- User registration and login
- Real-time chat functionality
- Create and manage chat rooms
- Send and receive messages

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Angular CLI (for development)

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the backend directory with necessary environment variables (e.g., database connection, JWT secret).

4. Start the backend server:
   ```bash
   node server.js
   ```

The backend will run on `http://localhost:3000`.

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. For development, start the Angular dev server:
   ```bash
   ng serve --port 4200
   ```

The frontend will run on `http://localhost:4200`.

### Production Build

To build the frontend for production:

```bash
cd frontend
ng build --configuration production
```

The built files will be in `frontend/dist/messaging-frontend/`.

## Running the Application

1. Start the backend server as described above.
2. Start the frontend (either dev server or serve the built files).
3. Open your browser and navigate to `http://localhost:4200` (or the appropriate port).

## Testing

The application includes basic functionality for:
- User registration
- User login
- Creating chat rooms
- Sending messages

Test these features through the web interface.

## Architecture

- **Frontend**: Angular application with components for login, registration, chat list, and chat window.
- **Backend**: Node.js server with Express, handling authentication, chat management, and real-time messaging via Socket.IO.
- **Database**: Uses a database (configured in backend/database/db.js).

For more details, see `messaging_app_architecture.md`.