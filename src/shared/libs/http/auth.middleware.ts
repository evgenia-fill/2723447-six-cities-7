import type {RequestHandler} from 'express';
import type {MiddlewareInterface} from './middleware.interface.js';
import type {AuthContext} from './auth-context.js';

export class AuthMiddleware implements MiddlewareInterface {
  constructor(private readonly context: AuthContext) {}

  public readonly execute: RequestHandler = async (request, response, next): Promise<void> => {
    try {
      response.locals.authUserId = await this.context.userId(request);
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
