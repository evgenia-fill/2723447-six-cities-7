import {Router, type Request, type Response} from 'express';
import asyncHandler from 'express-async-handler';
import {StatusCodes} from 'http-status-codes';
import type {ControllerInterface} from './controller.interface.js';
import type {RouteInterface} from './route.interface.js';

export abstract class Controller implements ControllerInterface {
  public readonly router: Router = Router();

  protected addRoute(route: RouteInterface): void {
    this.router[route.method](route.path, ...(route.middlewares ?? []).map((middleware) => asyncHandler(middleware.execute)), asyncHandler(route.handler));
  }

  protected ok<T>(response: Response, data: T): void {
    response.status(StatusCodes.OK).json(data);
  }

  protected created<T>(response: Response, data: T): void {
    response.status(StatusCodes.CREATED).json(data);
  }

  protected noContent(response: Response): void {
    response.status(StatusCodes.NO_CONTENT).send();
  }

  protected bearer(request: Request): string | null {
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    return scheme?.toLowerCase() === 'bearer' && token ? token : null;
  }

}
