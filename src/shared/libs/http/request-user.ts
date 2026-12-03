import type {Request} from 'express';
import type {Types} from 'mongoose';
import type {AuthContext} from './auth-context.js';

export async function requestUserId(request: Request, context: AuthContext): Promise<Types.ObjectId | null> {
  return context.optionalUserId(request);
}

export async function requireUserId(request: Request, context: AuthContext): Promise<Types.ObjectId> {
  return context.userId(request);
}
