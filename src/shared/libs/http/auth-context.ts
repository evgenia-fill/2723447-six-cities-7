import {inject, injectable} from 'inversify';
import type {Request} from 'express';
import type {Types} from 'mongoose';
import {StatusCodes} from 'http-status-codes';
import {Component} from '../../container/types.js';
import type {AuthServiceInterface} from '../../../modules/auth/auth-service.interface.js';
import {HttpError} from './http-error.js';

@injectable()
export class AuthContext {
  constructor(@inject(Component.AuthService) private readonly auth: AuthServiceInterface) {}

  public async userId(request: Request): Promise<Types.ObjectId> {
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Требуется авторизация');
    }
    const user = await this.auth.check(token);
    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Токен недействителен');
    }
    return user._id;
  }

  public async optionalUserId(request: Request): Promise<Types.ObjectId | null> {
    if (!request.headers.authorization) {
      return null;
    }
    return this.userId(request);
  }
}
