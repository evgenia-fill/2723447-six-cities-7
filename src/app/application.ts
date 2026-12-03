import express, {type Express, type Request, type Response} from 'express';
import cors from 'cors';
import path from 'node:path';
import {mkdirSync} from 'node:fs';
import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import type {ConfigInterface} from '../shared/libs/config/config.interface.js';
import type {LoggerInterface} from '../shared/libs/logger/logger.interface.js';
import {DatabaseService} from '../shared/libs/database/database.service.js';
import {Component} from '../shared/container/types.js';
import {ExceptionFilter} from '../shared/libs/http/exception-filter.js';
import {UserController} from '../modules/user/user.controller.js';
import {AuthController} from '../modules/auth/auth.controller.js';
import {OfferController} from '../modules/offer/offer.controller.js';
import {PremiumController} from '../modules/offer/premium.controller.js';
import {FavoriteController} from '../modules/favorite/favorite.controller.js';
import {CommentController} from '../modules/comment/comment.controller.js';

@injectable()
export class Application {
  private readonly server: Express = express();

  constructor(
    @inject(Component.Logger) private readonly logger: LoggerInterface,
    @inject(Component.Config) private readonly config: ConfigInterface,
    @inject(Component.Database) private readonly database: DatabaseService,
    @inject(Component.ExceptionFilter) private readonly exceptions: ExceptionFilter,
    @inject(Component.UserController) private readonly users: UserController,
    @inject(Component.AuthController) private readonly auth: AuthController,
    @inject(Component.OfferController) private readonly offers: OfferController,
    @inject(Component.PremiumController) private readonly premium: PremiumController,
    @inject(Component.FavoriteController) private readonly favorites: FavoriteController,
    @inject(Component.CommentController) private readonly comments: CommentController
  ) {}

  public init(): void {
    this.registerMiddleware();
    this.registerRoutes();
    this.registerExceptionFilter();
    const port = this.config.get('PORT');
    this.server.listen(port, () => this.logger.info(`Приложение инициализировано. Порт: ${port}`));
    void this.database.connect().catch(() => this.logger.warn('Сервер запущен без соединения с MongoDB'));
  }

  private registerMiddleware(): void {
    this.server.use(cors());
    this.server.use(express.json());
    const uploads = path.resolve(this.config.get('UPLOAD_DIRECTORY'));
    mkdirSync(uploads, {recursive: true});
    this.server.use('/uploads', express.static(uploads));
    this.server.use('/assets', express.static(path.resolve('public')));
  }

  private registerRoutes(): void {
    this.server.use('/users', this.users.router);
    this.server.use('/auth', this.auth.router);
    this.server.use('/offers', this.comments.router);
    this.server.use('/offers', this.offers.router);
    this.server.use('/cities', this.premium.router);
    this.server.use('/favorites', this.favorites.router);
    this.server.use((_request: Request, response: Response): void => {
      response.status(StatusCodes.NOT_FOUND).json({message: 'Маршрут не найден'});
    });
  }

  private registerExceptionFilter(): void {
    this.server.use(this.exceptions.catch);
  }
}
