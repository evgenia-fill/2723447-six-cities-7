import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
import {toUserResponse} from '../../shared/libs/http/response.js';
import type {AuthServiceInterface} from './auth-service.interface.js';

@injectable()
export class AuthController extends Controller {
  constructor(
    @inject(Component.AuthService) private readonly auth: AuthServiceInterface,
    @inject(Component.AuthContext) private readonly context: AuthContext
  ) {
    super();
    this.addRoute({path: '/login', method: 'post', handler: async (request, response) => {
      const {email, password} = request.body as {email: string; password: string};
      try {
        this.ok(response, {token: await this.auth.login(email, password)});
      } catch (error) {
        if (error instanceof Error && error.message === 'Неверный email или пароль') {
          throw new HttpError(StatusCodes.UNAUTHORIZED, error.message);
        }
        throw error;
      }
    }});
    this.addRoute({path: '/check', method: 'get', handler: async (request, response) => {
      await this.context.userId(request);
      const token = this.bearer(request);
      const user = await this.auth.check(token as string);
      if (!user) {
        throw new HttpError(StatusCodes.UNAUTHORIZED, 'Токен недействителен');
      }
      this.ok(response, toUserResponse(user));
    }});
    this.addRoute({path: '/logout', method: 'post', handler: async (request, response) => {
      await this.context.userId(request);
      await this.auth.logout(this.bearer(request) as string);
      this.noContent(response);
    }});
  }
}
