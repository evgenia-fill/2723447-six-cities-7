import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import type {Request, Response} from 'express';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {ValidateDtoMiddleware} from '../../shared/libs/http/validate-dto.middleware.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {AuthMiddleware} from '../../shared/libs/http/auth.middleware.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
import {toUserResponse} from '../../shared/libs/http/response.js';
import type {AuthServiceInterface} from './auth-service.interface.js';
import {LoginDto} from './dto/login.dto.js';

@injectable()
export class AuthController extends Controller {
  constructor(
    @inject(Component.AuthService) private readonly auth: AuthServiceInterface,
    @inject(Component.AuthContext) private readonly context: AuthContext
  ) {
    super();
    this.addRoute({path: '/login', method: 'post', handler: this.login, middlewares: [new ValidateDtoMiddleware(LoginDto)]});
    this.addRoute({path: '/check', method: 'get', handler: this.check, middlewares: [new AuthMiddleware(this.context)]});
    this.addRoute({path: '/logout', method: 'post', handler: this.logout, middlewares: [new AuthMiddleware(this.context)]});
  }

  private readonly login = async (request: Request, response: Response): Promise<void> => {
    const {email, password} = request.body as LoginDto;
    try {
      this.ok(response, {token: await this.auth.login(email, password)});
    } catch (error) {
      if (error instanceof Error && error.message === 'Неверный email или пароль') {
        throw new HttpError(StatusCodes.UNAUTHORIZED, error.message);
      }
      throw error;
    }
  };

  private readonly check = async (request: Request, response: Response): Promise<void> => {
    await this.context.userId(request);
    const user = await this.auth.check(this.bearer(request) as string);
    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Токен недействителен');
    }
    this.ok(response, toUserResponse(user));
  };

  private readonly logout = async (request: Request, response: Response): Promise<void> => {
    await this.context.userId(request);
    await this.auth.logout(this.bearer(request) as string);
    this.noContent(response);
  };
}
