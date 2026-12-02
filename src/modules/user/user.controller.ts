import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import type {CreateUserDto} from './dto/create-user.dto.js';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {toUserResponse} from '../../shared/libs/http/response.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
import type {AuthServiceInterface} from '../auth/auth-service.interface.js';

@injectable()
export class UserController extends Controller {
  constructor(@inject(Component.AuthService) private readonly auth: AuthServiceInterface) {
    super();
    this.addRoute({path: '/', method: 'post', handler: async (request, response) => {
      if (request.headers.authorization) {
        throw new HttpError(StatusCodes.FORBIDDEN, 'Регистрация доступна только анонимным клиентам');
      }
      try {
        const user = await this.auth.register(request.body as CreateUserDto & {password: string});
        this.created(response, toUserResponse(user));
      } catch (error) {
        if (error instanceof Error && error.message === 'Пользователь с таким email уже существует') {
          throw new HttpError(StatusCodes.CONFLICT, error.message);
        }
        throw error;
      }
    }});
  }
}
