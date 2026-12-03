import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from '../../shared/libs/http/http-error.js';
import {CityValues} from './dto/create-offer.dto.js';
import type {Request, Response} from 'express';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {toOfferResponse} from '../../shared/libs/http/response.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {requestUserId} from '../../shared/libs/http/request-user.js';
import type {FavoriteServiceInterface} from '../favorite/favorite-service.interface.js';
import type {OfferServiceInterface} from './offer-service.interface.js';

@injectable()
export class PremiumController extends Controller {
  constructor(
    @inject(Component.OfferService) private readonly offers: OfferServiceInterface,
    @inject(Component.FavoriteService) private readonly favorites: FavoriteServiceInterface,
    @inject(Component.AuthContext) private readonly context: AuthContext
  ) {
    super();
    this.addRoute({path: '/:city/premium', method: 'get', handler: this.index});
  }

  private readonly index = async (request: Request, response: Response): Promise<void> => {
    if (!CityValues.includes(request.params.city)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Неизвестный город');
    }
    const userId = await requestUserId(request, this.context);
    const items = await this.offers.findPremium(request.params.city);
    this.ok(response, await Promise.all(items.map(async (offer) => toOfferResponse(offer,
      userId ? await this.favorites.has(userId, offer._id) : false))));
  };
}
