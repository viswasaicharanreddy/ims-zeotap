# API Reference

## Base URL
```
Development: http://localhost:4000/api
Production: https://api.ims.example.com/api
```

## Authentication

All API endpoints require one of the following:
- **Bearer Token**: `Authorization: Bearer <jwt-token>`
- **API Key**: `X-API-Key: <api-key>`

```bash
# Example with API Key
curl -H "X-API-Key: your-api-key" http://localhost:4000/api/work-items
```

## Common Response Format

All responses follow this format:

```json
{
  "success": true,
  "data": { /* endpoint-specific data */ },
  "error": null,
  "metadata": {
    "requestId": "uuid-string",
    "timestamp": "2024-01-15T10:30:00Z",
    "apiVersion": "v1"
  }
}
```

## Error Response

```json
{
  "success": false,
  "data": null,
  "error": {
    "message": "Error description",
    "code": "ERROR_CODE",
    "details": { /* additional context */ }
  },
  "metadata": {
    "requestId": "uuid-string",
    "timestamp": "2024-01-15T10:30:00Z",
    "apiVersion": "v1"
  }
}
```

## Endpoints

### Health Check

#### `GET /health`
Returns system health status including database and cache connectivity.

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "components": {
      "postgresql": { "status": "up", "responseTime": 2 },
      "mongodb": { "status": "up", "responseTime": 5 },
      "redis": { "status": "up", "responseTime": 1 }
    },
    "uptime": 3600
  }
}
```

**Status Codes:**
- `200` - System healthy
- `503` - System degraded or unhealthy

---

### Ingest Signal

#### `POST /ingest/signal`
Submit a signal for processing.

**Request Body:**
```json
{
  "componentId": "service-auth",
  "componentType": "service",
  "errorCode": "AUTH_TIMEOUT",
  "message": "Authentication service timeout after 30s",
  "severity": "P1",
  "metadata": {
    "userId": "user-123",
    "requestId": "req-456",
    "hostname": "server-01"
  }
}
```

**Parameters:**
- `componentId` (string, required): Unique identifier for the component
- `componentType` (enum, required): Type of component (service, database, cache, storage)
- `errorCode` (string, required): Error classification code
- `message` (string, required): Human-readable error description
- `severity` (enum, required): Alert priority (P0, P1, P2, P3)
- `metadata` (object, optional): Additional context data

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "signal-uuid",
    "workItemId": "work-item-uuid",
    "status": "OPEN",
    "componentId": "service-auth",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

**Status Codes:**
- `201` - Signal created
- `400` - Invalid input
- `429` - Rate limit exceeded (>1000 requests/minute per IP)

---

### Get Work Items

#### `GET /work-items`
Retrieve all work items with optional filtering and pagination.

**Query Parameters:**
- `status` (enum): Filter by status (OPEN, INVESTIGATING, RESOLVED, CLOSED)
- `priority` (enum): Filter by priority (P0, P1, P2, P3)
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20, max: 100)
- `sortBy` (string): Sort field (createdAt, priority, signalCount)
- `sortOrder` (enum): Sort direction (asc, desc)

**Example:**
```bash
curl "http://localhost:4000/api/work-items?status=OPEN&priority=P0&page=1&limit=20&sortBy=createdAt&sortOrder=desc"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "work-item-uuid",
      "component_id": "service-auth",
      "component_type": "service",
      "priority": "P1",
      "status": "OPEN",
      "title": "Authentication Service Timeout",
      "signal_count": 5,
      "signal_ids": ["sig-1", "sig-2", "sig-3", "sig-4", "sig-5"],
      "alerts_sent": ["email", "slack"],
      "created_at": "2024-01-15T10:30:00Z",
      "updated_at": "2024-01-15T10:35:00Z"
    }
  ],
  "metadata": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

**Status Codes:**
- `200` - Success
- `400` - Invalid query parameters

---

### Get Dashboard State

#### `GET /work-items/dashboard/state`
Retrieve aggregated dashboard data including status breakdown and metrics.

**Response:**
```json
{
  "success": true,
  "data": {
    "workItems": [
      /* array of work items */
    ],
    "statusCounts": {
      "OPEN": 15,
      "INVESTIGATING": 8,
      "RESOLVED": 42,
      "CLOSED": 200
    },
    "priorityCounts": {
      "P0": 2,
      "P1": 8,
      "P2": 25,
      "P3": 30
    },
    "averageResolutionTime": 45,
    "mttr": 38,
    "lastUpdated": "2024-01-15T10:35:00Z"
  },
  "metadata": {
    "cacheHit": true,
    "responseTime": 5
  }
}
```

**Status Codes:**
- `200` - Success
- `503` - Service unavailable

---

### Get Work Item Details

#### `GET /work-items/:id`
Retrieve detailed information about a specific work item.

**URL Parameters:**
- `id` (string, required): Work item UUID

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "work-item-uuid",
    "component_id": "service-auth",
    "component_type": "service",
    "priority": "P1",
    "status": "INVESTIGATING",
    "title": "Authentication Service Timeout",
    "signal_count": 5,
    "signal_ids": ["sig-1", "sig-2"],
    "alerts_sent": ["email", "slack"],
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:35:00Z",
    "rca": {
      "id": "rca-uuid",
      "root_cause_category": "database_performance",
      "fix_applied": "Increased connection pool from 10 to 50",
      "prevention_steps": "Implement connection pool monitoring",
      "incident_start": "2024-01-15T10:30:00Z",
      "incident_end": "2024-01-15T11:15:00Z",
      "mttr_minutes": 45,
      "submitted_at": "2024-01-15T11:20:00Z"
    },
    "signals": [
      {
        "id": "sig-1",
        "timestamp": "2024-01-15T10:30:00Z",
        "component_id": "service-auth",
        "error_code": "AUTH_TIMEOUT"
      }
    ]
  }
}
```

**Status Codes:**
- `200` - Success
- `404` - Work item not found

---

### Update Work Item Status

#### `PATCH /work-items/:id`
Update the status of a work item (with state machine validation).

**URL Parameters:**
- `id` (string, required): Work item UUID

**Request Body:**
```json
{
  "status": "INVESTIGATING",
  "notes": "Checking database connections"
}
```

**Valid State Transitions:**
- OPEN → INVESTIGATING → RESOLVED → CLOSED
- Any status → OPEN (reopen)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "work-item-uuid",
    "status": "INVESTIGATING",
    "updated_at": "2024-01-15T10:35:00Z"
  }
}
```

**Status Codes:**
- `200` - Success
- `400` - Invalid status or transition
- `404` - Work item not found

---

### Submit RCA (Root Cause Analysis)

#### `POST /work-items/:id/rca`
Submit RCA for a resolved incident.

**URL Parameters:**
- `id` (string, required): Work item UUID

**Request Body:**
```json
{
  "rootCauseCategory": "database_performance",
  "fixApplied": "Increased connection pool from 10 to 50",
  "preventionSteps": "Implement connection pool monitoring with alerts",
  "incidentStart": "2024-01-15T10:30:00Z",
  "incidentEnd": "2024-01-15T11:15:00Z"
}
```

**Parameters:**
- `rootCauseCategory` (enum, required): Category of root cause
- `fixApplied` (string, required): Description of fix applied
- `preventionSteps` (string, required): Steps to prevent recurrence
- `incidentStart` (ISO timestamp, required): When incident started
- `incidentEnd` (ISO timestamp, required): When incident was resolved

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "rca-uuid",
    "workItemId": "work-item-uuid",
    "mttrMinutes": 45,
    "submittedAt": "2024-01-15T11:20:00Z"
  }
}
```

**Status Codes:**
- `201` - RCA created
- `400` - Invalid input or work item not in RESOLVED status
- `404` - Work item not found

---

## Rate Limiting

API endpoints enforce rate limiting:
- **Ingest endpoints**: 1000 requests/minute per IP
- **API endpoints**: 100 requests/minute per IP

Headers returned:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705324200
```

When limit exceeded:
```json
{
  "statusCode": 429,
  "error": "Too Many Requests",
  "retryAfter": 60
}
```

---

## Pagination

Large result sets use cursor-based pagination:

```json
{
  "data": [ /* items */ ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 500,
    "totalPages": 25
  }
}
```

---

## Filtering & Sorting

Query syntax:
```bash
# Filter
?status=OPEN&priority=P0,P1

# Sort
?sortBy=createdAt&sortOrder=desc

# Combine
?status=OPEN&priority=P0&sortBy=priority&sortOrder=asc&page=2&limit=50
```

---

## WebSocket Events

Connect to `ws://localhost:4000/ws` for real-time updates:

**Client → Server:**
```json
{
  "type": "subscribe",
  "channels": ["work-items", "signals", "metrics"]
}
```

**Server → Client:**
```json
{
  "type": "work-item-updated",
  "data": { /* updated work item */ },
  "timestamp": "2024-01-15T10:35:00Z"
}
```

---

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| VALIDATION_ERROR | 400 | Invalid input parameters |
| UNAUTHORIZED | 401 | Missing or invalid authentication |
| FORBIDDEN | 403 | Insufficient permissions |
| NOT_FOUND | 404 | Resource not found |
| CONFLICT | 409 | Resource already exists or invalid state transition |
| RATE_LIMIT_EXCEEDED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Server error |
| SERVICE_UNAVAILABLE | 503 | Database or service unavailable |

---

## Example Workflows

### Complete Incident Lifecycle

```bash
# 1. Ingest signal
curl -X POST http://localhost:4000/api/ingest/signal \
  -H "Content-Type: application/json" \
  -d '{
    "componentId": "service-auth",
    "componentType": "service",
    "errorCode": "AUTH_TIMEOUT",
    "message": "Timeout",
    "severity": "P1"
  }'

# 2. Check dashboard
curl http://localhost:4000/api/work-items/dashboard/state

# 3. Get work item details
curl http://localhost:4000/api/work-items/work-item-uuid

# 4. Update status to investigating
curl -X PATCH http://localhost:4000/api/work-items/work-item-uuid \
  -H "Content-Type: application/json" \
  -d '{"status": "INVESTIGATING"}'

# 5. Mark as resolved
curl -X PATCH http://localhost:4000/api/work-items/work-item-uuid \
  -H "Content-Type: application/json" \
  -d '{"status": "RESOLVED"}'

# 6. Submit RCA
curl -X POST http://localhost:4000/api/work-items/work-item-uuid/rca \
  -H "Content-Type: application/json" \
  -d '{
    "rootCauseCategory": "database_performance",
    "fixApplied": "Increased pool",
    "preventionSteps": "Add monitoring",
    "incidentStart": "2024-01-15T10:30:00Z",
    "incidentEnd": "2024-01-15T11:15:00Z"
  }'

# 7. Close incident
curl -X PATCH http://localhost:4000/api/work-items/work-item-uuid \
  -H "Content-Type: application/json" \
  -d '{"status": "CLOSED"}'
```
