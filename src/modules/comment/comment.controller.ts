import {inject, injectable} from 'inversify';
import type {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {Types} from 'mongoose';
import {Component} from '../../shared/container/types.js';
import {Controller} from '../../shared/libs/http/controller.js';
import {AuthContext} from '../../shared/libs/http/auth-context.js';
import {AuthMiddleware} from '../../shared/libs/http/auth.middleware.js';
import {ValidateObjectIdMiddleware} from '../../shared/libs/http/validate-object-id.middleware.js';
import {DocumentExistsMiddleware} from '../../shared/libs/http/document-exists.middleware.js';
import {ValidateDtoMiddleware} from '../../shared/libs/http/validate-dto.middleware.js';
import {requireUserId} from '../../shared/libs/http/request-user.js';
import {HttpError} from '../../shared/libs/http/http-error.js';
import {toUserResponse} from '../../shared/libs/http/response.js';
import type {CommentServiceInterface} from './comment-service.interface.js';
import type {OfferServiceInterface} from '../offer/offer-service.interface.js';
import type {UserServiceInterface} from '../user/user-service.interface.js';
import type {CommentDocument} from './comment.model.js';
import type {HydratedDocument} from 'mongoose';
import {CreateCommentDto} from './dto/create-comment.dto.js';

@injectable()
export class CommentController extends Controller {
  constructor(
    @inject(Component.CommentService) private readonly comments: CommentServiceInterface,
    @inject(Component.OfferService) offers: OfferServiceInterface,
    @inject(Component.UserService) private readonly users: UserServiceInterface,
    @inject(Component.AuthContext) private readonly context: AuthContext
  ) {
    super();
    const validId = new ValidateObjectIdMiddleware('offerId');
    const exists = new DocumentExistsMiddleware(offers, 'offerId', 'Предложение');
    this.addRoute({path: '/:offerId/comments', method: 'get', handler: this.index, middlewares: [validId, exists]});
    this.addRoute({path: '/:offerId/comments', method: 'post', handler: this.create, middlewares: [validId, new ValidateDtoMiddleware(CreateCommentDto), new AuthMiddleware(this.context), exists]});
  }

  private readonly index = async (request: Request, response: Response): Promise<void> => {
    const offerId = new Types.ObjectId(request.params.offerId);
    const comments = await this.comments.findByOffer(offerId);
    this.ok(response, await Promise.all(comments.map((comment) => this.toResponse(comment))));
  };

  private readonly create = async (request: Request, response: Response): Promise<void> => {
    const authorId = await requireUserId(request, this.context);
    const offerId = new Types.ObjectId(request.params.offerId);
    const author = await this.users.findById(authorId);
    if (!author) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Пользователь не найден');
    }
    const comment = await this.comments.create(offerId, authorId, request.body as CreateCommentDto);
    this.created(response, await this.toResponse(comment));
  };

  private async toResponse(comment: HydratedDocument<CommentDocument>) {
    const user = await this.users.findById(comment.author);
    return {id: String(comment._id), text: comment.text, rating: comment.rating,
      postDate: comment.createdAt, author: user ? toUserResponse(user) : null};
  }
}
