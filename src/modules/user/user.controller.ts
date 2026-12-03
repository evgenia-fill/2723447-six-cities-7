import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import type {Request, Response} from 'express';
import {unlink} from 'node:fs/promises';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {ValidateDtoMiddleware} from '../../shared/libs/http/validate-dto.middleware.js';
import {ValidateObjectIdMiddleware} from '../../shared/libs/http/validate-object-id.middleware.js';
import {DocumentExistsMiddleware} from '../../shared/libs/http/document-exists.middleware.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {AuthMiddleware} from '../../shared/libs/http/auth.middleware.js';
import {OwnerMiddleware} from '../../shared/libs/http/owner.middleware.js';
import {UploadFileMiddleware} from '../../shared/libs/http/upload-file.middleware.js';
import type {ConfigInterface} from '../../shared/libs/config/config.interface.js';
import {toUserResponse} from '../../shared/libs/http/response.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
import type {AuthServiceInterface} from '../auth/auth-service.interface.js';
import type {UserServiceInterface} from './user-service.interface.js';
import {CreateUserDto} from './dto/create-user.dto.js';

@injectable()
export class UserController extends Controller {
  constructor(
    @inject(Component.AuthService) private readonly auth: AuthServiceInterface,
    @inject(Component.UserService) private readonly users: UserServiceInterface,
    @inject(Component.AuthContext) private readonly context: AuthContext,
    @inject(Component.Config) config: ConfigInterface
  ) {
    super();
    this.addRoute({path: '/', method: 'post', handler: this.create, middlewares: [new ValidateDtoMiddleware(CreateUserDto)]});
    this.addRoute({path: '/:userId/avatar', method: 'post', handler: this.uploadAvatar, middlewares: [
      new ValidateObjectIdMiddleware('userId'),
      new AuthMiddleware(this.context),
      new OwnerMiddleware('userId'),
      new UploadFileMiddleware(config.get('UPLOAD_DIRECTORY'), 'avatar'),
      new DocumentExistsMiddleware(users, 'userId', 'Пользователь')
    ]});
  }

  private readonly create = async (request: Request, response: Response): Promise<void> => {
    if (request.headers.authorization) {
      await this.context.userId(request);
      throw new HttpError(StatusCodes.FORBIDDEN, 'Регистрация доступна только анонимным клиентам');
    }
    try {
      const user = await this.auth.register(request.body as CreateUserDto);
      this.created(response, toUserResponse(user));
    } catch (error) {
      if (error instanceof Error && error.message === 'Пользователь с таким email уже существует') {
        throw new HttpError(StatusCodes.CONFLICT, error.message);
      }
      throw error;
    }
  };

  private readonly uploadAvatar = async (request: Request, response: Response): Promise<void> => {
    if (!request.file) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Необходимо передать файл в поле avatar');
    }
    const avatarUrl = `${request.protocol}://${request.get('host')}/uploads/${request.file.filename}`;
    try {
      const user = await this.users.updateAvatar(request.params.userId, avatarUrl);
      if (!user) {
        throw new HttpError(StatusCodes.NOT_FOUND, 'Пользователь не найден');
      }
      this.ok(response, toUserResponse(user));
    } catch (error) {
      await unlink(request.file.path).catch(() => undefined);
      throw error;
    }
  };
}
