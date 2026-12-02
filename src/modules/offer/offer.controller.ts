import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import {isValidObjectId, Types} from 'mongoose';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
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
    this.addRoute({path: '/', method: 'get', handler: async (request, response) => {
      const limit = request.query.limit === undefined ? 60 : Number(request.query.limit);
      if (!Number.isSafeInteger(limit) || limit < 1) {
        throw new HttpError(StatusCodes.BAD_REQUEST, 'Некорректный limit');
      }
      const userId = await this.context.optionalUserId(request);
      const items = await this.offers.find(limit);
      this.ok(response, await Promise.all(items.map(async (offer) => toOfferResponse(offer,
        userId ? await this.favorites.has(userId, offer._id) : false))));
    }});
    this.addRoute({path: '/', method: 'post', handler: async (request, response) => {
      const userId = await this.context.userId(request);
      const offer = await this.offers.create(request.body as CreateOfferDto, userId);
      this.created(response, await this.detail(offer));
    }});
    this.addRoute({path: '/:offerId', method: 'get', handler: async (request, response) => {
      const id = this.objectId(request.params.offerId);
      const offer = await this.offers.findById(id);
      if (!offer) {
        throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
      }
      const userId = await this.context.optionalUserId(request);
      this.ok(response, await this.detail(offer, userId ? await this.favorites.has(userId, id) : false));
    }});
    this.addRoute({path: '/:offerId', method: 'patch', handler: async (request, response) => {
      const userId = await this.context.userId(request);
      const offer = await this.offers.update(String(this.objectId(request.params.offerId)), userId, request.body as UpdateOfferDto);
      if (!offer) {
        await this.checkOwnership(request.params.offerId, userId);
        throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
      }
      this.ok(response, await this.detail(offer));
    }});
    this.addRoute({path: '/:offerId', method: 'delete', handler: async (request, response) => {
      const userId = await this.context.userId(request);
      const offer = await this.offers.delete(String(this.objectId(request.params.offerId)), userId);
      if (!offer) {
        await this.checkOwnership(request.params.offerId, userId);
        throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
      }
      this.noContent(response);
    }});
  }

  private async checkOwnership(id: string, userId: Types.ObjectId): Promise<void> {
    const offer = await this.offers.findById(id);
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }
    if (!offer.host.equals(userId)) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Нет доступа к чужому предложению');
    }
  }

  private async detail(offer: HydratedDocument<OfferDocument>, favorite = false) {
    const user = await this.users.findById(offer.host);
    return toOfferResponse(offer, favorite, true, user ? toUserResponse(user) : undefined);
  }

  private objectId(id: string): Types.ObjectId {
    if (!isValidObjectId(id)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Некорректный идентификатор');
    }
    return new Types.ObjectId(id);
  }
}
