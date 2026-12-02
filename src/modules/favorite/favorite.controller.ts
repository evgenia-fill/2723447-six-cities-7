import {inject, injectable} from 'inversify';
import {Types} from 'mongoose';
import type {Request, Response} from 'express';
import type {HydratedDocument} from 'mongoose';
import type {OfferDocument} from '../offer/offer.model.js';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {AuthMiddleware} from '../../shared/libs/http/auth.middleware.js';
import {ValidateObjectIdMiddleware} from '../../shared/libs/http/validate-object-id.middleware.js';
import {DocumentExistsMiddleware} from '../../shared/libs/http/document-exists.middleware.js';
import {requireUserId} from '../../shared/libs/http/request-user.js';
import {toOfferResponse} from '../../shared/libs/http/response.js';
import type {FavoriteServiceInterface} from './favorite-service.interface.js';
import type {OfferServiceInterface} from '../offer/offer-service.interface.js';

@injectable()
export class FavoriteController extends Controller {
  constructor(
    @inject(Component.FavoriteService) private readonly favorites: FavoriteServiceInterface,
    @inject(Component.OfferService) offers: OfferServiceInterface,
    @inject(Component.AuthContext) private readonly context: AuthContext
  ) {
    super();
    const validId = new ValidateObjectIdMiddleware('offerId');
    const authenticated = new AuthMiddleware(this.context);
    const exists = new DocumentExistsMiddleware(offers, 'offerId', 'Предложение');
    this.addRoute({path: '/', method: 'get', handler: this.index, middlewares: [authenticated]});
    this.addRoute({path: '/:offerId', method: 'put', handler: this.create, middlewares: [validId, authenticated, exists]});
    this.addRoute({path: '/:offerId', method: 'delete', handler: this.delete, middlewares: [validId, authenticated, exists]});
  }

  private readonly index = async (request: Request, response: Response): Promise<void> => {
    const userId = await requireUserId(request, this.context);
    this.ok(response, (await this.favorites.findByUser(userId)).map((offer) => toOfferResponse(offer, true)));
  };

  private readonly create = async (request: Request, response: Response): Promise<void> => {
    const userId = await requireUserId(request, this.context);
    const id = new Types.ObjectId(request.params.offerId);
    const offer = response.locals.offerId as HydratedDocument<OfferDocument>;
    await this.favorites.add(userId, id);
    this.ok(response, toOfferResponse(offer, true));
  };

  private readonly delete = async (request: Request, response: Response): Promise<void> => {
    const userId = await requireUserId(request, this.context);
    await this.favorites.remove(userId, new Types.ObjectId(request.params.offerId));
    this.noContent(response);
  };
}
