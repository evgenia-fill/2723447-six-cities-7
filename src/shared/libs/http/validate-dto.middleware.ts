import {plainToInstance, type ClassConstructor} from 'class-transformer';
import {validate} from 'class-validator';
import {StatusCodes} from 'http-status-codes';
import type {RequestHandler} from 'express';
import type {MiddlewareInterface} from './middleware.interface.js';
import {HttpError} from './http-error.js';

export class ValidateDtoMiddleware<T extends object> implements MiddlewareInterface {
  constructor(private readonly dto: ClassConstructor<T>) {}

  public readonly execute: RequestHandler = async (request, _response, next) => {
    if (!request.body || typeof request.body !== 'object' || Array.isArray(request.body)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Ожидается JSON-объект');
    }
    const data = plainToInstance(this.dto, request.body as Record<string, unknown>);
    const errors = await validate(data, {whitelist: true, forbidNonWhitelisted: true, validationError: {target: false, value: false}});
    if (errors.length > 0) {
      const message = errors.flatMap((error) => Object.values(error.constraints ?? {})).join('; ');
      throw new HttpError(StatusCodes.BAD_REQUEST, message || 'Некорректные данные запроса');
    }
    request.body = data;
    next();
  };
}
