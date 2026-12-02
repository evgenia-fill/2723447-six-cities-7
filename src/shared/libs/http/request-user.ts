import type {Request} from 'express';
import {Types} from 'mongoose';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from './http-error.js';
import type {AuthContext} from './auth-context.js';

export async function requestUserId(request: Request, context: AuthContext): Promise<Types.ObjectId | null> {
  const authenticated = await context.optionalUserId(request);
  if (authenticated) {
    return authenticated;
  }
  const raw = request.body?.userId ?? request.body?.hostId ?? request.body?.authorId ?? request.query.userId;
  if (typeof raw !== 'string' || !/^[0-9a-fA-F]{24}$/.test(raw)) {
    return null;
  }
  return new Types.ObjectId(raw);
}

export async function requireUserId(request: Request, context: AuthContext): Promise<Types.ObjectId> {
  const id = await requestUserId(request, context);
  if (!id) {
    throw new HttpError(StatusCodes.BAD_REQUEST, 'Укажите userId или передайте Bearer-токен');
  }
  return id;
}
