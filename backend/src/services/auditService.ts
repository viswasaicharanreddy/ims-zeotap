import { pgPool } from '../config/database';
import logger from '../config/logger';

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  changes: Record<string, any>;
  status: 'success' | 'failure';
  statusCode?: number;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}

class AuditService {
  async log(
    userId: string,
    action: string,
    resource: string,
    resourceId: string,
    changes: Record<string, any>,
    status: 'success' | 'failure',
    ipAddress: string,
    userAgent: string,
    statusCode?: number
  ): Promise<void> {
    try {
      const auditLog: AuditLog = {
        id: require('uuid').v4(),
        userId,
        action,
        resource,
        resourceId,
        changes,
        status,
        statusCode,
        ipAddress,
        userAgent,
        timestamp: new Date(),
      };

      // For now, just log to console/logger
      // In production, this would be stored in a dedicated audit table
      logger.info('Audit Log', auditLog);
    } catch (error) {
      logger.error('Failed to create audit log', { error });
    }
  }

  // Query audit logs
  async queryLogs(
    filters: {
      userId?: string;
      action?: string;
      resource?: string;
      startDate?: Date;
      endDate?: Date;
      limit?: number;
    }
  ): Promise<AuditLog[]> {
    try {
      let query = 'SELECT * FROM audit_logs WHERE 1=1';
      const params: any[] = [];

      if (filters.userId) {
        query += ` AND user_id = $${params.length + 1}`;
        params.push(filters.userId);
      }
      if (filters.action) {
        query += ` AND action = $${params.length + 1}`;
        params.push(filters.action);
      }
      if (filters.resource) {
        query += ` AND resource = $${params.length + 1}`;
        params.push(filters.resource);
      }
      if (filters.startDate) {
        query += ` AND timestamp >= $${params.length + 1}`;
        params.push(filters.startDate);
      }
      if (filters.endDate) {
        query += ` AND timestamp <= $${params.length + 1}`;
        params.push(filters.endDate);
      }

      query += ` ORDER BY timestamp DESC LIMIT ${filters.limit || 100}`;

      const result = await pgPool.query(query, params);
      return result.rows;
    } catch (error) {
      logger.error('Failed to query audit logs', { error });
      return [];
    }
  }
}

export const auditService = new AuditService();
