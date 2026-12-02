import type {RequestHandler} from 'express';

export interface RouteInterface {
  path: string;
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  handler: RequestHandler;
}
