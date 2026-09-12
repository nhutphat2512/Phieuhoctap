export type AuditLogCategory = 'security' | 'admin' | 'classroom' | 'config' | 'system' | 'auth';

export type AuditLogSeverity = 'low' | 'medium' | 'high' | 'critical';

export type AuditLogStatus = 'success' | 'failed' | 'warning';

export interface AuditLogEntry {
  id: string;
  timestamp: number; // Unix timestamp in ms
  timeFormatted: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  adminRole: string;
  action: string;
  category: AuditLogCategory;
  severity: AuditLogSeverity;
  details: string;
  targetResource?: string;
  ip: string;
  location?: string;
  userAgent?: string;
  status: AuditLogStatus;
  metadata?: Record<string, any>;
  isSyncedWithFirestore?: boolean;
  isSample?: boolean;
}

export interface AuditLogFilterOptions {
  searchQuery: string;
  category: 'all' | AuditLogCategory;
  severity: 'all' | AuditLogSeverity;
  status: 'all' | AuditLogStatus;
  dateRange: 'all' | 'today' | '7days' | '30days';
}
