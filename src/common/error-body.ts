export interface ErrorBody {
  statusCode: number;
  errorCode: string;
  message: string;
  details?: Record<string, string[]>;
  path: string;
  timestamp: string;
  requestId?: string;
}
