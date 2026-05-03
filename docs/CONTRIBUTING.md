# Contributing Guide

## Code Standards

### TypeScript

- Strict mode enabled (`strict: true` in tsconfig.json)
- No `any` types - use explicit types or generics
- Interfaces for public APIs, types for internal use
- JSDoc comments for exported functions
- Meaningful variable names (no `x`, `y`, `temp`)

```typescript
// ✅ Good
interface WorkItemInput {
  componentId: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
}

function createWorkItem(input: WorkItemInput): Promise<WorkItem> {
  // Implementation
}

// ❌ Bad
function createWorkItem(x: any): Promise<any> {
  // Implementation
}
```

### React Components

- Functional components with hooks
- Props typed with interfaces
- Memoization for performance-critical components
- One component per file
- Descriptive hook names

```typescript
// ✅ Good
interface DashboardProps {
  workItems: WorkItem[];
  onRefresh: () => Promise<void>;
}

const Dashboard: React.FC<DashboardProps> = ({ workItems, onRefresh }) => {
  const [isLoading, setIsLoading] = useState(false);
  
  return <div>{/* ... */}</div>;
};

export default Dashboard;

// ❌ Bad
const Dashboard = (props: any) => {
  return <div>{/* ... */}</div>;
};
```

## File Structure

### Backend
```
src/
├── config/          # Configuration loaders
├── middleware/      # Express middleware
├── models/          # Database models & types
├── routes/          # Route handlers
├── services/        # Business logic
├── utils/           # Utilities & helpers
└── index.ts         # App entry point
```

### Frontend
```
src/
├── api/             # API client & queries
├── components/      # Reusable components
├── contexts/        # React contexts
├── hooks/           # Custom hooks
├── pages/           # Page components
├── styles/          # Global styles
└── main.tsx         # App entry point
```

## Coding Patterns

### Error Handling

Use custom error class for consistent error handling:

```typescript
// ✅ Good
import { AppError } from '../utils/errorHandler';

try {
  const result = await database.query(sql);
  return result;
} catch (error) {
  throw new AppError(
    'Database query failed',
    500,
    { originalError: error }
  );
}

// Use in route
export const handler = asyncHandler(async (req, res, next) => {
  const data = await getWorkItem(req.params.id);
  res.json(successResponse(data));
});
```

### Validation

Use Zod schemas for input validation:

```typescript
// ✅ Good
import { createSignalSchema } from '../utils/validation';
import { validateRequest } from '../utils/validation';

router.post('/signals', validateRequest(createSignalSchema), handler);

// ❌ Bad - manual validation
router.post('/signals', (req, res) => {
  if (!req.body.componentId) {
    return res.status(400).json({ error: 'Missing componentId' });
  }
  // More manual checks...
});
```

### Caching

Use cache-aside pattern:

```typescript
// ✅ Good
const data = await cacheService.getOrSet<WorkItem[]>(
  'work_items:dashboard',
  () => fetchWorkItemsFromDatabase(),
  300 // 5 minutes
);

// ❌ Bad - always query database
const data = await fetchWorkItemsFromDatabase();
```

### State Management

Use React Context for global state:

```typescript
// ✅ Good
const { notifications, success, error } = useNotification();

function MyComponent() {
  return (
    <button onClick={() => success('Operation completed')}>
      Action
    </button>
  );
}

// ❌ Bad - prop drilling
function MyComponent(props: { onNotify: (msg: string) => void }) {
  return <button onClick={() => props.onNotify('msg')}>Action</button>;
}
```

## Testing

### Backend Unit Tests

```typescript
// src/services/signalProcessor.test.ts
describe('SignalProcessor', () => {
  let processor: SignalProcessor;
  
  beforeEach(() => {
    processor = new SignalProcessor();
  });
  
  describe('processSignal', () => {
    it('should create work item for new component', async () => {
      const signal = createMockSignal();
      
      const result = await processor.processSignal(signal);
      
      expect(result).toEqual(expect.objectContaining({
        componentId: signal.componentId,
        status: 'OPEN'
      }));
    });
    
    it('should return error for invalid signal', async () => {
      const invalidSignal = { componentId: '' };
      
      await expect(processor.processSignal(invalidSignal))
        .rejects
        .toThrow('Invalid signal');
    });
  });
});
```

### Frontend Component Tests

```typescript
// src/components/Dashboard.test.tsx
import { render, screen } from '@testing-library/react';
import Dashboard from './Dashboard';

describe('Dashboard', () => {
  it('should display work items', () => {
    const workItems = [{ id: '1', title: 'Incident 1' }];
    
    render(<Dashboard workItems={workItems} onRefresh={jest.fn()} />);
    
    expect(screen.getByText('Incident 1')).toBeInTheDocument();
  });
});
```

### Integration Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific suite
npm test signalProcessor.test.ts

# Watch mode
npm test -- --watch
```

## Performance Guidelines

### Backend

1. **Database Queries**
   - Use EXPLAIN ANALYZE to check query plans
   - Add indexes for frequently filtered columns
   - Avoid N+1 queries

2. **Caching**
   - Cache expensive computations
   - Invalidate strategically
   - Monitor cache hit rates

3. **Async Operations**
   - Use batch operations when possible
   - Avoid blocking the event loop
   - Set appropriate timeouts

### Frontend

1. **Rendering**
   - Use React.memo for expensive components
   - Implement virtual scrolling for large lists
   - Code-split routes

2. **Network**
   - Debounce search inputs
   - Batch API requests
   - Implement request cancellation

3. **State**
   - Normalize state shape
   - Minimize re-renders
   - Use appropriate data structures

## Security Guidelines

1. **Input Validation**
   - Always validate user input
   - Sanitize before database queries
   - Use parameterized queries

2. **Authentication**
   - Use strong JWT secrets
   - Implement token expiration
   - Refresh tokens before expiry

3. **Authorization**
   - Check permissions for all sensitive operations
   - Implement role-based access control
   - Log access attempts

4. **Data Protection**
   - Hash sensitive data
   - Encrypt in transit (TLS)
   - Implement CORS properly

## Documentation

- Add JSDoc to all public functions
- Update API documentation in OpenAPI spec
- Document breaking changes in CHANGELOG
- Keep architecture docs current

```typescript
/**
 * Processes incoming signals and creates work items
 * @param signals - Array of incoming signals
 * @returns Promise of processed work items
 * @throws {AppError} If processing fails
 * 
 * @example
 * const workItems = await processSignals(signals);
 */
export async function processSignals(signals: Signal[]): Promise<WorkItem[]> {
  // Implementation
}
```

## Pull Request Process

1. **Create Branch**
   ```bash
   git checkout -b feature/component-name
   # or
   git checkout -b fix/issue-description
   ```

2. **Make Changes**
   - Follow code standards
   - Add tests for new functionality
   - Update documentation

3. **Test Locally**
   ```bash
   npm run lint
   npm run type-check
   npm run test
   npm run build
   ```

4. **Commit Messages**
   ```
   feat: Add signal deduplication logic
   fix: Correct WebSocket connection URL
   refactor: Simplify cache invalidation
   docs: Update deployment guide
   ```

5. **Push & Create PR**
   ```bash
   git push origin feature/component-name
   ```

6. **PR Description Template**
   ```markdown
   ## Description
   Brief description of changes
   
   ## Related Issue
   Fixes #123
   
   ## Type of Change
   - [ ] Bug fix
   - [ ] New feature
   - [ ] Breaking change
   
   ## Testing
   - [ ] Unit tests added
   - [ ] Integration tests added
   - [ ] Manual testing completed
   
   ## Checklist
   - [ ] Code follows style guidelines
   - [ ] Documentation updated
   - [ ] No new warnings generated
   ```

## Common Tasks

### Adding a New API Endpoint

1. **Create route handler**
   ```typescript
   // src/routes/myfeature.ts
   export const router = express.Router();
   
   router.post('/', validateRequest(mySchema), asyncHandler(async (req, res) => {
     const data = await myService.process(req.body);
     res.json(successResponse(data));
   }));
   ```

2. **Add validation schema**
   ```typescript
   // src/utils/validation.ts
   export const mySchema = z.object({
     field: z.string().min(1)
   });
   ```

3. **Implement service logic**
   ```typescript
   // src/services/myService.ts
   export const process = async (input: MyInput): Promise<MyOutput> => {
     // Business logic
   };
   ```

4. **Register route**
   ```typescript
   // src/index.ts
   app.use('/api/myfeature', myFeatureRouter);
   ```

5. **Update OpenAPI spec**
   ```json
   {
     "paths": {
       "/myfeature": {
         "post": {
           "requestBody": { ... },
           "responses": { ... }
         }
       }
     }
   }
   ```

### Adding a New React Hook

1. **Create hook file**
   ```typescript
   // src/hooks/useMyHook.ts
   export function useMyHook() {
     // Hook logic
   }
   ```

2. **Add tests**
   ```typescript
   // src/hooks/useMyHook.test.ts
   describe('useMyHook', () => {
     // Tests
   });
   ```

3. **Update hooks export**
   ```typescript
   // src/hooks/index.ts
   export { useMyHook } from './useMyHook';
   ```

## Troubleshooting

### Build Failures

```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check TypeScript errors
npm run type-check

# Run linter
npm run lint:fix
```

### Test Failures

```bash
# Run specific test
npm test -- signalProcessor.test.ts

# Run in watch mode
npm test -- --watch

# Generate coverage report
npm run test:coverage
```

### Performance Issues

```bash
# Profile backend
node --prof src/index.ts
node --prof-process isolate-*.log > profile.txt

# Frontend performance
npm run build
npm run analyze
```

## Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [React Documentation](https://react.dev/)
- [Jest Testing](https://jestjs.io/docs/getting-started)
- [PostgreSQL Best Practices](https://wiki.postgresql.org/wiki/Performance_Optimization)
