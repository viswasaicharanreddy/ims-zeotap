# Kubernetes Deployment Configuration

This directory contains Kubernetes manifests for deploying the Incident Management System (IMS) to a production Kubernetes cluster.

## Prerequisites

- Kubernetes cluster 1.24+ (EKS, GKE, AKS, or self-managed)
- kubectl configured with cluster access
- Helm 3+ (for package management)
- cert-manager (for TLS certificate management)
- ingress-nginx (for Ingress controller)

## Quick Start

### 1. Create Namespace

```bash
kubectl create namespace ims
```

### 2. Install cert-manager (if not already installed)

```bash
helm repo add jetstack https://charts.jetstack.io
helm install cert-manager jetstack/cert-manager \
  --namespace cert-manager \
  --create-namespace \
  --set installCRDs=true
```

### 3. Deploy Infrastructure Services

```bash
# Deploy PostgreSQL
kubectl apply -f postgres-statefulset.yaml

# Deploy MongoDB
kubectl apply -f mongo-statefulset.yaml

# Deploy Redis
kubectl apply -f redis-deployment.yaml

# Wait for all to be ready
kubectl wait --for=condition=Ready pods -l app=postgres -n ims --timeout=300s
kubectl wait --for=condition=Ready pods -l app=mongo -n ims --timeout=300s
kubectl wait --for=condition=Ready pods -l app=redis -n ims --timeout=300s
```

### 4. Deploy Application Services

```bash
# Deploy Backend
kubectl apply -f backend-deployment.yaml

# Deploy Frontend
kubectl apply -f frontend-deployment.yaml

# Deploy Ingress
kubectl apply -f ingress.yaml

# Wait for deployments to be ready
kubectl wait --for=condition=available --timeout=300s deployment/ims-backend -n ims
kubectl wait --for=condition=available --timeout=300s deployment/ims-frontend -n ims
```

### 5. Verify Deployment

```bash
# Check all pods
kubectl get pods -n ims

# Check services
kubectl get svc -n ims

# Check ingress
kubectl get ingress -n ims

# View logs
kubectl logs -f deployment/ims-backend -n ims
kubectl logs -f deployment/ims-frontend -n ims
```

## File Descriptions

### backend-deployment.yaml
- Backend API service deployment
- 3 replicas with pod anti-affinity (spreads pods across nodes)
- Horizontal Pod Autoscaler (3-10 replicas based on CPU/memory)
- Pod Disruption Budget for high availability
- Resource requests/limits
- Health checks (liveness & readiness probes)
- ConfigMaps and Secrets integration

### frontend-deployment.yaml
- Frontend web server deployment
- 2 replicas with pod anti-affinity
- HPA configuration (2-5 replicas)
- Custom Nginx configuration with security headers
- SPA routing support
- Static asset caching
- Network policy for ingress/egress control

### postgres-statefulset.yaml
- PostgreSQL database StatefulSet
- Persistent volume claim for data persistence
- Database initialization with schema and indexes
- Single replica (can be scaled to 3+ for HA)
- Health checks for reliability
- Resource allocation

### mongo-statefulset.yaml
- MongoDB document database StatefulSet
- Persistent volume claim for data
- Database and user initialization
- TTL indexes for automatic data cleanup
- Single replica (scale to 3+ for replication)
- Resource allocation

### redis-deployment.yaml
- Redis cache service
- Persistence with AOF (append-only file)
- LRU eviction policy for memory management
- Persistent volume claim
- Single replica
- Resource allocation

### ingress.yaml
- Ingress controller configuration
- TLS/SSL certificate management with cert-manager
- Path-based routing for frontend and backend
- Rate limiting
- CORS configuration
- Network policies for pod-to-pod communication
- ClusterIssuer for Let's Encrypt certificates

## Customization

### Environment Variables

Edit the ConfigMap and Secret in backend-deployment.yaml:

```bash
kubectl edit configmap ims-config -n ims
kubectl edit secret ims-secrets -n ims
```

### Database Credentials

Update secrets with production credentials:

```bash
kubectl patch secret ims-secrets -n ims -p \
  '{"data":{"PG_PASSWORD":"'$(echo -n 'your-secure-password' | base64)'"}}'
```

### Replicas & Scaling

Manually scale deployments:

```bash
kubectl scale deployment ims-backend --replicas=5 -n ims
```

Or update HPA:

```bash
kubectl edit hpa ims-backend-hpa -n ims
```

### Resource Limits

Modify resource requests/limits in deployment files:

```yaml
resources:
  requests:
    cpu: 200m
    memory: 256Mi
  limits:
    cpu: 500m
    memory: 512Mi
```

### Ingress Domain

Update hostname in ingress.yaml:

```bash
sed -i 's/ims.example.com/your-domain.com/g' ingress.yaml
kubectl apply -f ingress.yaml
```

## Monitoring & Logging

### View Logs

```bash
# Backend logs
kubectl logs -f deployment/ims-backend -n ims --all-containers=true

# Frontend logs
kubectl logs -f deployment/ims-frontend -n ims

# Database logs
kubectl logs -f statefulset/postgres -n ims
```

### Access Pods

```bash
# Backend shell
kubectl exec -it deployment/ims-backend -n ims -- /bin/sh

# PostgreSQL
kubectl exec -it statefulset/postgres -n ims -- psql -U ims -d ims_db
```

### Port Forwarding

```bash
# Access backend locally
kubectl port-forward svc/ims-backend 4000:80 -n ims

# Access frontend locally
kubectl port-forward svc/ims-frontend 3000:80 -n ims
```

## Disaster Recovery

### Backup Strategy

```bash
# PostgreSQL backup
kubectl exec statefulset/postgres -n ims -- \
  pg_dump -U ims ims_db > backup-$(date +%Y%m%d).sql

# MongoDB backup
kubectl exec statefulset/mongo -n ims -- \
  mongodump --username=admin --password=$MONGO_PASSWORD --out=/backup

# Store backups
gsutil -m cp backup-*.sql gs://ims-backups/postgres/
gsutil -m cp -r backup/ gs://ims-backups/mongo/
```

### Restore from Backup

```bash
# PostgreSQL restore
kubectl exec statefulset/postgres -n ims -- \
  psql -U ims ims_db < backup-20240115.sql

# MongoDB restore
kubectl exec statefulset/mongo -n ims -- \
  mongorestore --username=admin --password=$MONGO_PASSWORD /backup
```

## Troubleshooting

### Pod not starting

```bash
# Check pod status
kubectl describe pod <pod-name> -n ims

# Check events
kubectl get events -n ims --sort-by='.lastTimestamp'
```

### Database connection issues

```bash
# Test PostgreSQL
kubectl exec -it deployment/ims-backend -n ims -- \
  pg_isready -h postgres -U ims

# Test MongoDB
kubectl exec -it deployment/ims-backend -n ims -- \
  mongosh mongodb://mongo:27017
```

### Certificate issues

```bash
# Check certificate status
kubectl get certificate -n ims

# Describe certificate
kubectl describe certificate ims-tls-cert -n ims

# Check cert-manager logs
kubectl logs -n cert-manager deployment/cert-manager
```

### Resource limits

```bash
# Check node resources
kubectl top nodes

# Check pod resources
kubectl top pods -n ims

# Edit resource limits
kubectl set resources deployment ims-backend \
  --requests=cpu=200m,memory=256Mi \
  --limits=cpu=500m,memory=512Mi \
  -n ims
```

## Production Checklist

- [ ] Update domain names in ingress.yaml
- [ ] Set strong database passwords in secrets
- [ ] Configure persistent volume storage class
- [ ] Set up monitoring (Prometheus, Grafana)
- [ ] Configure log aggregation (ELK, Datadog)
- [ ] Enable pod security policies
- [ ] Configure network policies
- [ ] Set up backup strategy
- [ ] Configure alerting rules
- [ ] Load test the system
- [ ] Document runbook procedures
- [ ] Set up incident response procedures

## Additional Resources

- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Best Practices](https://kubernetes.io/docs/concepts/configuration/overview/)
- [Security](https://kubernetes.io/docs/concepts/security/)
- [Logging](https://kubernetes.io/docs/concepts/cluster-administration/logging/)
