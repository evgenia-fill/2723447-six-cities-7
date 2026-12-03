import {StatusCodes} from 'http-status-codes';

export class HttpError extends Error {
  constructor(public readonly statusCode: StatusCodes, message: string) {
    super(message);
    this.name = 'HttpError';
  }
}
