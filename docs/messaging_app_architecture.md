# Messaging App Architecture Design

## System Overview

This document outlines the architecture for a professional messaging application similar to Telegram. The app supports real-time messaging, user authentication, private and group chats, and media sharing. Key requirements include:

- **User Load**: Up to 10,000 concurrent users
- **Scalability**: Horizontal scaling with microservices architecture
- **Security**: End-to-end encryption for messages
- **PWA Features**: Full offline messaging support (message queuing and sync)
- **Authentication**: JWT with refresh tokens

### Technology Stack
- **Frontend**: Angular with Progressive Web App (PWA) capabilities
- **Backend**: Node.js with Express.js framework
- **Database**: SQLite (file-based for simplicity, with potential migration to distributed DB for scaling)
- **Real-time Communication**: WebSockets (via Socket.io)
- **Encryption**: AES-256 for end-to-end encryption

## High-Level System Architecture

The system follows a microservices architecture for scalability. Components include:

- **Frontend Service**: Angular PWA client
- **API Gateway**: Handles routing and authentication
- **Auth Service**: Manages user registration, login, and JWT tokens
- **Messaging Service**: Handles real-time messaging and chat management
- **Media Service**: Manages file uploads and storage
- **Database**: SQLite with connection pooling

```mermaid
graph TD
    A[Angular PWA Client] --> B[API Gateway]
    B --> C[Auth Service]
    B --> D[Messaging Service]
    B --> E[Media Service]
    C --> F[SQLite Database]
    D --> F
    E --> F
    D --> G[WebSocket Server]
    A --> G
```

## Frontend Architecture (Angular PWA)

### Components
- **Auth Components**: Login, Register, Profile
- **Chat Components**: Chat List, Message Thread, Group Management
- **Media Components**: File Upload, Image Viewer
- **PWA Features**: Service Worker for offline caching, Push Notifications

### State Management
- NgRx for global state (user session, chat data)
- IndexedDB for offline message storage

### Routing
- Lazy-loaded modules for chats, settings, etc.
- Guards for authentication

### Offline Support
- Service Worker caches static assets and API responses
- IndexedDB stores pending messages for sync when online

## Backend Architecture (Node.js Express)

### Microservices Structure
- **Auth Microservice**: Handles JWT issuance, validation, user management
- **Messaging Microservice**: Manages chats, messages, real-time events
- **Media Microservice**: Handles file uploads, storage, and retrieval

### APIs
- RESTful APIs for CRUD operations
- WebSocket endpoints for real-time messaging
- GraphQL optional for complex queries

### Security
- HTTPS enforced
- Rate limiting with express-rate-limit
- Input validation with Joi
- End-to-end encryption: Messages encrypted client-side before sending

### Scalability
- Horizontal scaling with PM2 or Kubernetes
- Load balancing with Nginx
- Caching with Redis for session data

## Database Schema (SQLite)

### Tables
- **Users**: id, username, email, password_hash, public_key, created_at
- **Chats**: id, type (private/group), name, created_by, created_at
- **ChatMembers**: chat_id, user_id, role, joined_at
- **Messages**: id, chat_id, sender_id, content (encrypted), media_id, timestamp, status
- **Media**: id, filename, file_path, type, size, uploaded_by, uploaded_at
- **Sessions**: user_id, token, refresh_token, expires_at

### Relationships
- Users 1:N Chats (via ChatMembers)
- Chats 1:N Messages
- Messages 1:1 Media (optional)

## Key Features Specifications

### User Authentication
- Registration with email verification
- Login with JWT tokens (access + refresh)
- Password reset via email
- Profile management

### Real-Time Messaging
- WebSocket connections for instant delivery
- Message status: sent, delivered, read
- Typing indicators
- Online/offline status

### Private and Group Chats
- Private: 1-on-1 conversations
- Group: Multiple users, admin roles
- Chat creation, member management

### Media Sharing
- Support for images, videos, documents
- File upload with progress
- Thumbnail generation
- Secure storage with access controls

### End-to-End Encryption
- RSA for key exchange
- AES for message encryption
- Client-side encryption/decryption

### PWA Offline Support
- Cache messages locally
- Queue outgoing messages
- Sync when online
- Push notifications for new messages

## Data Models

### User Model
```typescript
interface User {
  id: string;
  username: string;
  email: string;
  publicKey: string;
  createdAt: Date;
}
```

### Chat Model
```typescript
interface Chat {
  id: string;
  type: 'private' | 'group';
  name?: string;
  members: User[];
  createdAt: Date;
}
```

### Message Model
```typescript
interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string; // encrypted
  media?: Media;
  timestamp: Date;
  status: 'sent' | 'delivered' | 'read';
}
```

### Media Model
```typescript
interface Media {
  id: string;
  filename: string;
  type: string;
  size: number;
  url: string;
}
```

## Component Diagrams

### Frontend Component Diagram
```mermaid
graph TD
    A[App Component] --> B[Auth Module]
    A --> C[Chat Module]
    A --> D[Media Module]
    B --> E[Login Component]
    B --> F[Register Component]
    C --> G[ChatList Component]
    C --> H[MessageThread Component]
    D --> I[FileUpload Component]
```

### Backend Service Diagram
```mermaid
graph TD
    A[API Gateway] --> B[Auth Service]
    A --> C[Messaging Service]
    A --> D[Media Service]
    B --> E[User Repository]
    C --> F[Chat Repository]
    C --> G[Message Repository]
    D --> H[Media Repository]
    E --> I[SQLite DB]
    F --> I
    G --> I
    H --> I
```

## Technical Specifications

### Performance Requirements
- Response time < 100ms for API calls
- Support 10,000 concurrent WebSocket connections
- Message delivery latency < 50ms

### Security Requirements
- All data encrypted in transit (TLS 1.3)
- End-to-end encryption for messages
- Secure key management
- Regular security audits

### Scalability Requirements
- Auto-scaling based on load
- Database read replicas
- CDN for media files

### Deployment
- Docker containers for each microservice
- Kubernetes orchestration
- CI/CD pipeline with automated testing

### Monitoring
- Application metrics with Prometheus
- Logging with ELK stack
- Error tracking with Sentry

## Summary

This architecture provides a scalable, secure messaging platform capable of handling 10,000 concurrent users. The microservices design allows for independent scaling of components, while end-to-end encryption ensures privacy. The PWA frontend enables offline functionality, making the app accessible even without internet connectivity. Future enhancements could include voice/video calls and advanced media processing.