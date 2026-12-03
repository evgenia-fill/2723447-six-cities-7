import {StatusCodes} from 'http-status-codes';
import {unlink} from 'node:fs/promises';
import type {RequestHandler} from 'express';
import type {DocumentFinderInterface} from './document-finder.interface.js';
import type {MiddlewareInterface} from './middleware.interface.js';
import {HttpError} from './http-error.js';

export class DocumentExistsMiddleware implements MiddlewareInterface {
  constructor(private readonly service: DocumentFinderInterface, private readonly parameter: string, private readonly resource: string) {
  }

  public readonly execute: RequestHandler = async (request, response, next) => {
    try {
      const document = await this.service.findById(request.params[this.parameter]);
      if (!document) {
        throw new HttpError(StatusCodes.NOT_FOUND, `${this.resource} не найден`);
      }
      response.locals[this.parameter] = document;
      return next();
    } catch (error) {
      if (request.file) {
        await unlink(request.file.path).catch(() => undefined);
      }
      return next(error);
    }
  };
}
