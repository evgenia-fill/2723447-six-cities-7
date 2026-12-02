import {inject, injectable} from 'inversify';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {toOfferResponse} from '../../shared/libs/http/response.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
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
    this.addRoute({path: '/:city/premium', method: 'get', handler: async (request, response) => {
      const userId = await this.context.optionalUserId(request);
      const items = await this.offers.findPremium(request.params.city);
      this.ok(response, await Promise.all(items.map(async (offer) => toOfferResponse(offer,
        userId ? await this.favorites.has(userId, offer._id) : false))));
    }});
  }
}
