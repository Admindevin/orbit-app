# Load Testing Guide

## Overview
This document describes the load testing strategy for the Orbit application.

## Tools
We use the following tools for load testing:
- **k6**: For API load testing
- **Artillery**: For WebSocket testing
- **Google Cloud Load Testing**: For distributed load testing

## Test Scenarios

### API Endpoints
- User registration and login
- Post creation and retrieval
- Comment operations
- Notification streams
- Search queries

### Performance Targets
- **Response Time**: 95% of requests under 200ms
- **Error Rate**: Less than 1% errors
- **Throughput**: 1000 requests per second per service

## Running Load Tests

### Local Testing
```bash
# Install k6
brew install k6

# Run basic load test
npm run test:load

# Run specific scenario
k6 run tests/load/auth-test.js