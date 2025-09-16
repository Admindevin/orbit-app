# Orbit Social Media Application

A modern, scalable social media platform built with Next.js, Node.js, and Google Cloud Platform.

## Features

- **User Profiles**: Customizable user profiles with avatars and bios
- **Content Feed**: Infinite scrolling feed with posts, comments, and likes
- **Real-time Notifications**: Instant notifications for interactions
- **Media Uploads**: Support for images and videos with processing
- **Search**: Advanced search across users and content
- **Messaging**: Real-time private messaging
- **Analytics**: User engagement and content analytics

## Tech Stack

### Frontend
- **Next.js 14** with React 18
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Redux Toolkit** for state management

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **PostgreSQL** with Prisma ORM
- **Redis** for caching and sessions
- **Google Cloud Storage** for media
- **Google Pub/Sub** for messaging

### Infrastructure
- **Google Kubernetes Engine (GKE)** for orchestration
- **Google Cloud SQL** for managed PostgreSQL
- **Google Memorystore** for managed Redis
- **Google Cloud Build** for CI/CD
- **Terraform** for infrastructure as code

## Quick Start

### Prerequisites
- Node.js 18+
- Docker and Docker Compose
- PostgreSQL 15+
- Redis 7+

### Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/orbit-app.git
   cd orbit-app