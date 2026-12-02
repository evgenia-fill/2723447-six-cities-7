import {isValidObjectId} from 'mongoose';
import {StatusCodes} from 'http-status-codes';
import type {RequestHandler} from 'express';
import {HttpError} from './http-error.js';
import type {MiddlewareInterface} from './middleware.interface.js';

export class ValidateObjectIdMiddleware implements MiddlewareInterface {
  constructor(private readonly parameter: string) {}

  public readonly execute: RequestHandler = (request, _response, next) => {
    const id = request.params[this.parameter];
    if (!id || !/^[0-9a-fA-F]{24}$/.test(id) || !isValidObjectId(id)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, `Некорректный идентификатор: ${this.parameter}`);
    }
    next();
  };
}
