# Deployment Guide

## Prerequisites

- Node.js 20+
- PostgreSQL 16+
- MongoDB 7+
- Redis 7+
- Docker & Docker Compose (for containerized deployment)
- Kubernetes cluster (for production)

## Development Deployment

### Local Setup

1. **Clone Repository**
```bash
git clone https://github.com/zeotap/ims.git
cd ims
```

2. **Install Dependencies**
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

3. **Configure Environment**
```bash
# Backend
cp .env.development .env.local

# Frontend
cp .env.local.example .env.local
```

4. **Start Services**
```bash
# Start all services with Docker Compose
docker-compose up

# Or start individually
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev

# Terminal 3 - PostgreSQL
pg_ctl start

# Terminal 4 - MongoDB
mongod

# Terminal 5 - Redis
redis-server
```

5. **Verify Setup**
- Backend: http://localhost:4000/health
- Frontend: http://localhost:3000
- API Docs: http://localhost:4000/api-docs

## Docker Deployment

### Build Images

```bash
# Build backend
docker build -t ims-backend:latest ./backend

# Build frontend
docker build -t ims-frontend:latest ./frontend

# Or use docker-compose
docker-compose build
```

### Run with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down

# Clean up volumes
docker-compose down -v
```

## Kubernetes Deployment

### Prerequisites

```bash
# Install kubectl
kubectl cluster-info

# Create namespace
kubectl create namespace ims

# Create secrets
kubectl create secret generic ims-secrets \
  --from-literal=pg-host=postgres.default.svc.cluster.local \
  --from-literal=pg-password=secure-password \
  --from-literal=mongodb-uri=mongodb://mongo:27017/ims_signals \
  -n ims
```

### Deploy Services

```bash
# Apply ConfigMaps
kubectl apply -f k8s/configmap.yaml -n ims

# Deploy PostgreSQL
kubectl apply -f k8s/postgres.yaml -n ims

# Deploy MongoDB
kubectl apply -f k8s/mongodb.yaml -n ims

# Deploy Redis
kubectl apply -f k8s/redis.yaml -n ims

# Deploy Backend
kubectl apply -f k8s/backend.yaml -n ims

# Deploy Frontend
kubectl apply -f k8s/frontend.yaml -n ims

# Check deployment status
kubectl get deployments -n ims

# View pod logs
kubectl logs -f deployment/ims-backend -n ims
```

## AWS Deployment

### Using ECS (Elastic Container Service)

```bash
# Create ECR repositories
aws ecr create-repository --repository-name ims-backend
aws ecr create-repository --repository-name ims-frontend

# Push images
aws ecr get-login-password | docker login --username AWS --password-stdin $AWS_ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com

docker tag ims-backend:latest $AWS_ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com/ims-backend:latest
docker push $AWS_ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com/ims-backend:latest

# Create task definitions
aws ecs register-task-definition --cli-input-json file://task-definition-backend.json

# Create ECS service
aws ecs create-service --cluster ims-production --service-name ims-backend --task-definition ims-backend --desired-count 3
```

### Using RDS & ElastiCache

```bash
# Create RDS PostgreSQL
aws rds create-db-instance \
  --db-instance-identifier ims-db \
  --db-instance-class db.t3.medium \
  --engine postgres \
  --allocated-storage 100 \
  --master-username admin \
  --master-user-password $DB_PASSWORD

# Create ElastiCache Redis
aws elasticache create-cache-cluster \
  --cache-cluster-id ims-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1

# Create DocumentDB (MongoDB)
aws docdb create-db-cluster \
  --db-cluster-identifier ims-mongo \
  --engine docdb \
  --master-username admin \
  --master-user-password $DB_PASSWORD
```

## GCP Deployment

### Using Cloud Run

```bash
# Push to Artifact Registry
gcloud builds submit --tag gcr.io/$PROJECT_ID/ims-backend ./backend

# Deploy backend
gcloud run deploy ims-backend \
  --image gcr.io/$PROJECT_ID/ims-backend \
  --platform managed \
  --region us-central1 \
  --set-env-vars="NODE_ENV=production"

# Deploy frontend
gcloud run deploy ims-frontend \
  --image gcr.io/$PROJECT_ID/ims-frontend \
  --platform managed \
  --region us-central1
```

### Using Cloud SQL & Memorystore

```bash
# Create Cloud SQL instance
gcloud sql instances create ims-db \
  --database-version POSTGRES_16 \
  --tier db-g1-small \
  --region us-central1

# Create Memorystore (Redis)
gcloud redis instances create ims-redis \
  --size=1 \
  --region=us-central1
```

## Azure Deployment

### Using App Service

```bash
# Create resource group
az group create --name ims-rg --location eastus

# Create App Service plan
az appservice plan create --name ims-plan --resource-group ims-rg --sku B2

# Deploy backend
az webapp create --resource-group ims-rg --plan ims-plan --name ims-backend
az webapp deployment source config-zip --resource-group ims-rg --name ims-backend --src backend.zip

# Deploy frontend
az webapp create --resource-group ims-rg --plan ims-plan --name ims-frontend
```

## Post-Deployment Checklist

- [ ] Health checks passing
- [ ] Database migrations complete
- [ ] Redis cache operational
- [ ] WebSocket connections established
- [ ] SSL/TLS certificates valid
- [ ] Backup strategy verified
- [ ] Monitoring alerts configured
- [ ] Log aggregation active
- [ ] Load testing completed (>5k signals/s)
- [ ] Disaster recovery tested

## Monitoring & Alerts

### CloudWatch (AWS)

```bash
# Create alarm for high error rate
aws cloudwatch put-metric-alarm \
  --alarm-name ims-high-error-rate \
  --alarm-description "Alert when error rate > 5%" \
  --metric-name ErrorRate \
  --namespace IMS \
  --statistic Average \
  --period 300 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold
```

### Datadog Integration

```yaml
# datadog-agent-values.yaml
datadog:
  apiKey: ${DATADOG_API_KEY}
  appKey: ${DATADOG_APP_KEY}
  clusterName: ims-production
  
agents:
  enabled: true
  
logs:
  enabled: true
  
apm:
  enabled: true
```

## Troubleshooting

### Backend Startup Issues

```bash
# Check logs
docker logs ims-backend

# Verify database connection
psql -h localhost -U ims -d ims_db -c "SELECT 1"

# Check MongoDB
mongosh mongodb://localhost:27017

# Verify Redis
redis-cli ping
```

### Performance Issues

```bash
# Check query performance
EXPLAIN ANALYZE SELECT * FROM work_items ORDER BY created_at DESC LIMIT 50;

# Monitor Redis memory
redis-cli INFO memory

# Check index usage
SELECT schemaname, tablename, indexname FROM pg_indexes WHERE tablename = 'work_items';
```

### WebSocket Connection Issues

```javascript
// Test WebSocket connection
const ws = new WebSocket('ws://localhost:4000/ws');
ws.onopen = () => console.log('Connected');
ws.onerror = (e) => console.error('Error:', e);
```

## Rollback Procedures

### Database Rollback

```bash
# Using pg_dump backup
psql -d ims_db < backup-$(date +%Y%m%d).sql

# Using MongoDB backup
mongorestore --uri="mongodb://localhost:27017" dump/
```

### Application Rollback

```bash
# Kubernetes
kubectl rollout undo deployment/ims-backend -n ims

# Docker
docker service update --image ims-backend:previous ims_backend
```

## Maintenance Tasks

### Daily
- Monitor error rates
- Check disk space
- Review alert queue

### Weekly
- Database vacuum & analyze
- Index maintenance
- Backup verification

### Monthly
- Capacity planning
- Security updates
- Performance analysis
