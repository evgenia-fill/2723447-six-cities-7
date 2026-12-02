import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import {Types} from 'mongoose';
import type {Request, Response} from 'express';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
import {ValidateObjectIdMiddleware} from '../../shared/libs/http/validate-object-id.middleware.js';
import {requireUserId} from '../../shared/libs/http/request-user.js';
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
    const validId = new ValidateObjectIdMiddleware('offerId');
    this.addRoute({path: '/', method: 'get', handler: this.index});
    this.addRoute({path: '/:offerId', method: 'put', handler: this.create, middlewares: [validId]});
    this.addRoute({path: '/:offerId', method: 'delete', handler: this.delete, middlewares: [validId]});
  }

  private readonly index = async (request: Request, response: Response): Promise<void> => {
    const userId = await requireUserId(request, this.context);
    this.ok(response, (await this.favorites.findByUser(userId)).map((offer) => toOfferResponse(offer, true)));
  };

  private readonly create = async (request: Request, response: Response): Promise<void> => {
    const userId = await requireUserId(request, this.context);
    const id = new Types.ObjectId(request.params.offerId);
    const offer = await this.offers.findById(id);
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }
    await this.favorites.add(userId, id);
    this.ok(response, toOfferResponse(offer, true));
  };

  private readonly delete = async (request: Request, response: Response): Promise<void> => {
    const userId = await requireUserId(request, this.context);
    await this.favorites.remove(userId, new Types.ObjectId(request.params.offerId));
    this.noContent(response);
  };
}
