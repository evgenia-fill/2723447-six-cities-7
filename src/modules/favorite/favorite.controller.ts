import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import {isValidObjectId, Types} from 'mongoose';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
import {toOfferResponse} from '../../shared/libs/http/response.js';
import type {FavoriteServiceInterface} from './favorite-service.interface.js';
import type {OfferServiceInterface} from '../offer/offer-service.interface.js';

@injectable()
export class FavoriteController extends Controller {
  constructor(
    @inject(Component.FavoriteService) private readonly favorites: FavoriteServiceInterface,
    @inject(Component.OfferService) private readonly offers: OfferServiceInterface,
    @inject(Component.AuthContext) private readonly context: AuthContext
  ) {
    super();
    this.addRoute({path: '/', method: 'get', handler: async (request, response) => {
      const userId = await this.context.userId(request);
      this.ok(response, (await this.favorites.findByUser(userId)).map((offer) => toOfferResponse(offer, true)));
    }});
    this.addRoute({path: '/:offerId', method: 'put', handler: async (request, response) => {
      const userId = await this.context.userId(request);
      const id = this.objectId(request.params.offerId);
      const offer = await this.offers.findById(id);
      if (!offer) {
        throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
      }
      await this.favorites.add(userId, id);
      this.ok(response, toOfferResponse(offer, true));
    }});
    this.addRoute({path: '/:offerId', method: 'delete', handler: async (request, response) => {
      const userId = await this.context.userId(request);
      await this.favorites.remove(userId, this.objectId(request.params.offerId));
      this.noContent(response);
    }});
  }

  private objectId(id: string): Types.ObjectId {
    if (!isValidObjectId(id)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Некорректный идентификатор');
    }
    return new Types.ObjectId(id);
  }
}
