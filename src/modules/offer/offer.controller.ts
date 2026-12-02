import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import {Types} from 'mongoose';
import type {Request, Response} from 'express';
import type {HydratedDocument} from 'mongoose';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
import {ValidateDtoMiddleware} from '../../shared/libs/http/validate-dto.middleware.js';
import {ValidateObjectIdMiddleware} from '../../shared/libs/http/validate-object-id.middleware.js';
import {requestUserId, requireUserId} from '../../shared/libs/http/request-user.js';
import {toOfferResponse, toUserResponse} from '../../shared/libs/http/response.js';
import type {OfferServiceInterface} from './offer-service.interface.js';
import type {FavoriteServiceInterface} from '../favorite/favorite-service.interface.js';
import type {UserServiceInterface} from '../user/user-service.interface.js';
import type {HydratedDocument} from 'mongoose';
import type {OfferDocument} from './offer.model.js';
import type {CreateOfferDto} from './dto/create-offer.dto.js';
import type {UpdateOfferDto} from './dto/update-offer.dto.js';

@injectable()
export class OfferController extends Controller {
  constructor(
    @inject(Component.OfferService) private readonly offers: OfferServiceInterface,
    @inject(Component.FavoriteService) private readonly favorites: FavoriteServiceInterface,
    @inject(Component.UserService) private readonly users: UserServiceInterface,
    @inject(Component.AuthContext) private readonly context: AuthContext
  ) {
    super();
    const validId = new ValidateObjectIdMiddleware('offerId');
    this.addRoute({path: '/', method: 'get', handler: this.index});
    this.addRoute({path: '/', method: 'post', handler: this.create, middlewares: [new ValidateDtoMiddleware(CreateOfferDto)]});
    this.addRoute({path: '/:offerId', method: 'get', handler: this.show, middlewares: [validId]});
    this.addRoute({path: '/:offerId', method: 'patch', handler: this.update, middlewares: [validId, new ValidateDtoMiddleware(UpdateOfferDto)]});
    this.addRoute({path: '/:offerId', method: 'delete', handler: this.delete, middlewares: [validId]});
  }

  private readonly index = async (request: Request, response: Response): Promise<void> => {
    const limit = request.query.limit === undefined ? 60 : Number(request.query.limit);
    if (!Number.isSafeInteger(limit) || limit < 1) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Некорректный limit');
    }
    const userId = await requestUserId(request, this.context);
    const items = await this.offers.find(limit);
    this.ok(response, await Promise.all(items.map(async (offer) => toOfferResponse(offer,
      userId ? await this.favorites.has(userId, offer._id) : false))));
  };

  private readonly create = async (request: Request, response: Response): Promise<void> => {
    const userId = await requireUserId(request, this.context);
    if (!await this.users.findById(userId)) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Пользователь не найден');
    }
    const data = request.body as CreateOfferDto;
    const offer = await this.offers.create(data, userId);
    this.created(response, await this.detail(offer));
  };

  private readonly show = async (request: Request, response: Response): Promise<void> => {
    const id = new Types.ObjectId(request.params.offerId);
    const offer = await this.offers.findById(id);
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }
    const userId = await requestUserId(request, this.context);
    this.ok(response, await this.detail(offer, userId ? await this.favorites.has(userId, id) : false));
  };

  private readonly update = async (request: Request, response: Response): Promise<void> => {
    const existing = await this.offers.findById(request.params.offerId);
    if (!existing) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }
    const userId = await requestUserId(request, this.context) ?? existing.host;
    const offer = await this.offers.update(request.params.offerId, userId, request.body as UpdateOfferDto);
    if (!offer) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Нет доступа к чужому предложению');
    }
    this.ok(response, await this.detail(offer));
  };

  private readonly delete = async (request: Request, response: Response): Promise<void> => {
    const existing = await this.offers.findById(request.params.offerId);
    if (!existing) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }
    const userId = await requestUserId(request, this.context) ?? existing.host;
    const offer = await this.offers.delete(request.params.offerId, userId);
    if (!offer) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Нет доступа к чужому предложению');
    }
    this.noContent(response);
  };

  private async detail(offer: HydratedDocument<OfferDocument>, favorite = false) {
    const user = await this.users.findById(offer.host);
    return toOfferResponse(offer, favorite, true, user ? toUserResponse(user) : undefined);
  }
}
