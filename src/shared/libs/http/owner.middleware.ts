import {StatusCodes} from 'http-status-codes';
import type {RequestHandler} from 'express';
import type {MiddlewareInterface} from './middleware.interface.js';
import {HttpError} from './http-error.js';

export class OwnerMiddleware implements MiddlewareInterface {
  constructor(private readonly param: string) {}

  public readonly execute: RequestHandler = (request, response, next): void => {
    if (String(response.locals.authUserId) !== request.params[this.param]?.toLowerCase()) {
      return next(new HttpError(StatusCodes.FORBIDDEN, 'Нет доступа к чужому профилю'));
    }
    return next();
  };
}
