import {inject, injectable} from 'inversify';
import type {ErrorRequestHandler} from 'express';
import {StatusCodes} from 'http-status-codes';
import {Error as MongooseError} from 'mongoose';
import {Component} from '../../container/types.js';
import type {LoggerInterface} from '../logger/logger.interface.js';
import {HttpError} from './http-error.js';

@injectable()
export class ExceptionFilter {
  constructor(@inject(Component.Logger) private readonly logger: LoggerInterface) {}

  public readonly catch: ErrorRequestHandler = (error: unknown, _request, response, _next): void => {
    if (error instanceof HttpError) {
      this.logger.warn(`${error.statusCode}: ${error.message}`);
      response.status(error.statusCode).json({message: error.message});
      return;
    }
    if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
      this.logger.warn('400: Некорректный JSON');
      response.status(StatusCodes.BAD_REQUEST).json({message: 'Некорректный JSON'});
      return;
    }
    if (error instanceof MongooseError.CastError) {
      this.logger.warn(`400: ${error.message}`);
      response.status(StatusCodes.BAD_REQUEST).json({message: 'Некорректный идентификатор'});
      return;
    }
    if (error instanceof Error && 'code' in error && error.code === 11000) {
      this.logger.warn('409: Конфликт уникальных данных');
      response.status(StatusCodes.CONFLICT).json({message: 'Ресурс с такими данными уже существует'});
      return;
    }
    this.logger.error(error instanceof Error ? error.stack ?? error.message : String(error));
    response.status(StatusCodes.INTERNAL_SERVER_ERROR).json({message: 'Внутренняя ошибка сервера'});
  };
}
