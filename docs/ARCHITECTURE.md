# Architecture & System Design

## Overview

The Incident Management System (IMS) is an enterprise-grade, distributed incident management platform designed for high-throughput signal ingestion, intelligent deduplication, and collaborative incident resolution.

## Core Architecture

### Signal Flow Pipeline

```
Signal Ingestion (10k/s) 
    ↓
Rate Limiting (1k/s per IP)
    ↓
Ring Buffer (50k capacity)
    ↓
Signal Processor
  - 10s debounce window
  - Deduplication
  - Alert generation
    ↓
State Machine
  - OPEN → INVESTIGATING → RESOLVED → CLOSED
  - RCA validation gate
    ↓
WebSocket Broadcast → Live Dashboard
    ↓
Persistent Storage
  - PostgreSQL (transactions)
  - MongoDB (audit log)
  - Redis (hot cache)
```

## Component Responsibilities

### Backend Services

#### 1. **Ingestion Pipeline** (`ingestionPipeline.ts`)
- High-throughput signal ingestion
- Ring buffer with backpressure handling
- Async drain mechanism (50ms intervals)
- Rate limiting enforcement

#### 2. **Signal Processor** (`signalProcessor.ts`)
- Time-window debouncing (10s)
- Signal deduplication
- WorkItem creation
- Alert strategy execution

#### 3. **State Machine** (`stateMachine.ts`)
- Validates state transitions
- Enforces workflow rules
- Calculates MTTR (Mean Time To Recovery)
- RCA validation gate

#### 4. **Cache Service** (`cacheService.ts`)
- Redis-backed distributed cache
- Cache-aside pattern
- TTL management
- Pattern-based invalidation

#### 5. **Notification Service** (`notificationService.ts`)
- Multi-channel alerts (email, Slack, webhook, SMS)
- Alert templating
- Retry queue
- Mock mode for development

#### 6. **Audit Service** (`auditService.ts`)
- Complete change tracking
- User action logging
- Resource history
- Compliance reporting

#### 7. **Metrics Collector** (`metrics.ts`)
- Counters (incremental)
- Gauges (point-in-time)
- Histograms (distributions)
- Percentile calculations (p50, p95, p99)

#### 8. **Health Check Service** (`healthCheckService.ts`)
- Multi-component monitoring
- Response time tracking
- Cascading health status
- Memory pressure alerts

### Frontend Services

#### 1. **Theme Provider** (`ThemeContext.tsx`)
- Light/dark mode support
- CSS variable injection
- Persistent preferences
- Real-time switching

#### 2. **Notification System** (`NotificationContext.tsx`)
- Toast notifications
- Auto-dismiss with duration
- Multiple notification types
- Global notification management

#### 3. **Advanced Hooks**
- `useAsync` - Data fetching with loading states
- `usePagination` - Pagination logic
- `useDebounce` - Input debouncing
- `useLocalStorage` - Persistent client state
- `useAdvancedFilter` - Multi-field filtering and search

#### 4. **Advanced Components**
- `AdvancedTable` - Sortable, selectable table
- `Modal` - Reusable modal dialog
- `Alert` - Contextual alert banner

## Database Schema

### PostgreSQL (Source of Truth)

```sql
work_items
├── id (UUID) - PK
├── component_id (String)
├── component_type (Enum)
├── priority (Enum: P0-P3)
├── status (Enum: OPEN, INVESTIGATING, RESOLVED, CLOSED)
├── title (String)
├── signal_ids (UUID[])
├── created_at (Timestamp)
├── updated_at (Timestamp)
└── signal_count (Int)

rca_records
├── id (UUID) - PK
├── work_item_id (UUID) - FK
├── root_cause_category (Enum)
├── fix_applied (Text)
├── prevention_steps (Text)
├── incident_start (Timestamp)
├── incident_end (Timestamp)
├── mttr_minutes (Int)
└── submitted_at (Timestamp)

signal_timeseries
├── id (UUID) - PK
├── work_item_id (UUID) - FK
├── timestamp (Timestamp)
├── component_id (String)
└── error_code (String)

audit_logs
├── id (UUID) - PK
├── user_id (String)
├── action (String)
├── resource (String)
├── resource_id (String)
├── changes (JSON)
├── status (Enum: success, failure)
├── ip_address (String)
└── timestamp (Timestamp)
```

### MongoDB (Audit Log/Data Lake)

```
signals
├── _id (ObjectId)
├── id (String) - Unique signal ID
├── componentId (String)
├── componentType (Enum)
├── errorCode (String)
├── message (String)
├── severity (Enum: P0-P3)
├── metadata (Object)
├── timestamp (Date) - TTL: 30 days
└── createdAt (Date)
```

### Redis (Hot Cache)

```
dashboard:state → DashboardState (TTL: 10s)
work_item:{id} → WorkItem (TTL: 5m)
signals:{workItemId} → Signal[] (TTL: 1h)
stats:all → AggregateStats (TTL: 1m)
```

## Security Architecture

### Authentication & Authorization

- **Dev Mode**: API key header or mock auth
- **Production**: JWT-based authentication
- **RBAC**: Role-based access control (admin, user, viewer)
- **CORS**: Configured for frontend domain

### Data Protection

- **Encryption**: TLS for data in transit
- **SQL Injection Prevention**: Parameterized queries
- **CSRF Protection**: SameSite cookies
- **Rate Limiting**: Per-IP throttling

### Audit Trail

- All state changes logged
- User action tracking
- Resource modification history
- Compliance reporting

## Monitoring & Observability

### Metrics

- Request latency (p50, p95, p99)
- Signal ingestion rate
- Queue depth
- Cache hit rate
- Error rate by endpoint

### Health Checks

- PostgreSQL connectivity
- MongoDB replication lag
- Redis memory pressure
- Memory heap usage
- System uptime

### Logging

- Structured JSON logging
- Request ID correlation
- Log levels: debug, info, warn, error
- Cloud logging integration (Datadog, CloudWatch)

## Deployment Strategy

### Container Deployment

```dockerfile
# Backend
FROM node:20-slim
WORKDIR /app
COPY . .
RUN npm ci --only=production
CMD ["npm", "start"]

# Frontend
FROM node:20-slim AS build
COPY . .
RUN npm ci && npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
```

### Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ims-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ims-backend
  template:
    spec:
      containers:
      - name: backend
        image: registry.example.com/ims-backend:latest
        ports:
        - containerPort: 4000
        env:
        - name: PG_HOST
          valueFrom:
            secretKeyRef:
              name: ims-secrets
              key: pg-host
        livenessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 10
          periodSeconds: 5
```

## Performance Optimization

### Caching Strategy

- **Dashboard**: 10s TTL (frequently accessed)
- **WorkItems**: 5m TTL (changes infrequently)
- **Signals**: 1h TTL (historical data)
- Cache invalidation on mutations

### Database Optimization

- Compound indexes on high-cardinality fields
- Partition signal table by time (monthly)
- Read replicas for analytics
- Query plan analysis

### Frontend Optimization

- Code splitting by route
- Image lazy loading
- Virtual scrolling for large tables
- Service worker caching

## Disaster Recovery

### Backup Strategy

- Daily PostgreSQL snapshots (7-day retention)
- Hourly incremental MongoDB backups
- Cross-region replication
- Point-in-time recovery

### Failover Procedure

1. Health check detects primary failure
2. Automatic failover to standby
3. DNS switch (5-10s)
4. Notification alert sent
5. Post-incident review scheduled

## Cost Optimization

- Auto-scaling based on signal ingestion rate
- Spot instances for non-critical workloads
- Reserved instances for baseline capacity
- Data retention policies (archive after 90 days)

## Roadmap

### Q2 2024
- [ ] Machine learning-based anomaly detection
- [ ] Predictive alerting
- [ ] Integration with popular incident management tools

### Q3 2024
- [ ] Multi-tenant support
- [ ] Custom workflow engine
- [ ] Advanced analytics dashboard

### Q4 2024
- [ ] Mobile app (iOS/Android)
- [ ] Third-party marketplace
- [ ] Enterprise SSO integration
