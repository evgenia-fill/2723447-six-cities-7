import type {RequestHandler} from 'express';
import type {MiddlewareInterface} from './middleware.interface.js';

export interface RouteInterface {
  path: string;
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  handler: RequestHandler;
  middlewares?: MiddlewareInterface[];
}
