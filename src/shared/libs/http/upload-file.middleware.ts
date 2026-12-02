import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {nanoid} from 'nanoid';
import multer from 'multer';
import {extension} from 'mime-types';
import {StatusCodes} from 'http-status-codes';
import type {RequestHandler} from 'express';
import type {MiddlewareInterface} from './middleware.interface.js';
import {HttpError} from './http-error.js';

export class UploadFileMiddleware implements MiddlewareInterface {
  public readonly execute: RequestHandler;

  constructor(directory: string, field: string) {
    const destination = path.resolve(directory);
    const storage = multer.diskStorage({
      destination: (_request, _file, callback) => {
        void mkdir(destination, {recursive: true}).then(() => callback(null, destination)).catch((error: Error) => callback(error, destination));
      },
      filename: (_request, file, callback) => {
        const type = file.mimetype;
        if (type !== 'image/png' && type !== 'image/jpeg') {
          callback(new HttpError(StatusCodes.BAD_REQUEST, 'Поддерживаются только PNG и JPEG'), '');
          return;
        }
        const suffix = extension(type);
        if (!suffix) {
          callback(new HttpError(StatusCodes.BAD_REQUEST, 'Невозможно определить расширение файла'), '');
          return;
        }
        callback(null, `${nanoid()}.${suffix === 'jpeg' ? 'jpg' : suffix}`);
      }
    });
    const handler = multer({storage, limits: {fileSize: 5 * 1024 * 1024, files: 1}, fileFilter: (_request, file, callback) => {
      if (file.mimetype !== 'image/png' && file.mimetype !== 'image/jpeg') {
        callback(new HttpError(StatusCodes.BAD_REQUEST, 'Поддерживаются только PNG и JPEG'));
        return;
      }
      callback(null, true);
    }}).single(field);
    this.execute = (request, response, next) => handler(request, response, (error?: unknown) => {
      if (error instanceof multer.MulterError) {
        next(new HttpError(StatusCodes.BAD_REQUEST, error.code === 'LIMIT_FILE_SIZE' ? 'Файл превышает 5 МБ' : error.message));
        return;
      }
      next(error);
    });
  }
}
