import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
export class HttpError extends Error {
  constructor(public status: number, message: string, public code = 'REQUEST_FAILED') {
    super(message);
    this.name = 'HttpError';
  }
}
export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const requestId = String((req as any).requestId ?? req.headers['x-request-id'] ?? 'unknown');
  if (res.headersSent) return;
  if (error instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields.', details: error.flatten() }, requestId });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message }, requestId });
    return;
  }
  if (error?.code === 'P2002') {
    res.status(409).json({ error: { code: 'DUPLICATE_RESOURCE', message: 'A record with these details already exists.' }, requestId });
    return;
  }
  if (error?.code === 'P2025') {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested record was not found.' }, requestId });
    return;
  }
  if (error?.code === 'P2004' || error?.code === 'P2010') {
    res.status(409).json({ error: { code: 'CONSTRAINT_CONFLICT', message: 'The requested change conflicts with an existing record.' }, requestId });
    return;
  }
  console.error(JSON.stringify({ level: 'error', requestId, message: error?.message ?? 'Unhandled error' }));
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' }, requestId });
};
