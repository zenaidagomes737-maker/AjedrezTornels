# Ajedrez Online

## Overview

Ajedrez Online is a complete chess game platform similar to Lichess or Chess.com, built with React frontend and Node.js backend. The application supports real-time multiplayer chess games, AI opponents, tournaments, and user management. It features a modern responsive UI built with Tailwind CSS and uses Socket.io for real-time communication between players.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with Vite as the build tool for fast development and hot reloading
- **Styling**: Tailwind CSS for utility-first styling with custom chess piece and board styling
- **Real-time Communication**: Socket.io client for bidirectional communication with the backend
- **Build System**: Vite configured to serve on host 0.0.0.0 port 5000 for Replit compatibility

### Backend Architecture
- **Framework**: Express.js server with Socket.io for WebSocket connections
- **Game State Management**: In-memory storage using JavaScript Maps for game rooms and user sessions
- **CORS Configuration**: Enabled for cross-origin requests to support frontend-backend communication
- **Static File Serving**: Configured to serve built frontend files from dist directory

### Game Logic Architecture
- **Chess Board Representation**: Custom board state management with piece positioning
- **Move Validation**: Server-side validation of chess moves and game rules
- **Room System**: Dynamic game room creation with unique room IDs for multiplayer sessions
- **Real-time Synchronization**: Socket.io events for move broadcasting and game state updates

### Data Storage
- **Session Management**: In-memory user storage with socket ID mapping
- **Game State**: Temporary game room storage with board positions and player information
- **No Persistent Database**: Current implementation uses memory-based storage for simplicity

## External Dependencies

### Backend Dependencies
- **Express.js**: Web application framework for Node.js
- **Socket.io**: Real-time bidirectional event-based communication
- **CORS**: Cross-Origin Resource Sharing middleware for Express

### Frontend Dependencies
- **React**: User interface library for building interactive components
- **React DOM**: React rendering library for web applications
- **Socket.io Client**: Client-side library for Socket.io connections
- **Vite**: Fast build tool and development server
- **@vitejs/plugin-react**: Vite plugin for React support

### External Services
- **Tailwind CSS CDN**: Utility-first CSS framework loaded via CDN
- **Google Fonts**: Inter font family for typography
- **Node.js Runtime**: Server-side JavaScript runtime environment

### Development Tools
- **Vite Dev Server**: Hot module replacement and fast builds
- **npm/yarn**: Package management for dependencies
- **ES6 Modules**: Modern JavaScript module system