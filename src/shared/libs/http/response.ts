import {plainToInstance, Exclude, Expose} from 'class-transformer';
import type {HydratedDocument} from 'mongoose';
import type {UserDocument} from '../../../modules/user/user.model.js';
import type {OfferDocument} from '../../../modules/offer/offer.model.js';

@Exclude()
export class UserResponse {
  @Expose() public id!: string;
  @Expose() public name!: string;
  @Expose() public email!: string;
  @Expose() public avatarUrl?: string;
  @Expose() public isPro!: boolean;
}

@Exclude()
export class OfferResponse {
  @Expose() public id!: string;
  @Expose() public title!: string;
  @Expose() public description?: string;
  @Expose() public postDate!: Date;
  @Expose() public city!: string;
  @Expose() public previewImage!: string;
  @Expose() public images?: string[];
  @Expose() public isPremium!: boolean;
  @Expose() public isFavorite!: boolean;
  @Expose() public rating!: number;
  @Expose() public type!: string;
  @Expose() public bedrooms?: number;
  @Expose() public maxAdults?: number;
  @Expose() public price!: number;
  @Expose() public conveniences?: string[];
  @Expose() public commentsCount!: number;
  @Expose() public host?: UserResponse;
  @Expose() public location?: {latitude: number; longitude: number};
}

export function toUserResponse(user: HydratedDocument<UserDocument>): UserResponse {
  return plainToInstance(UserResponse, {...user.toObject(), id: String(user._id), avatarUrl: user.avatarUrl || '/assets/default-avatar.svg'}, {excludeExtraneousValues: true});
}

export function toOfferResponse(offer: HydratedDocument<OfferDocument>, favorite = false, details = false, host?: UserResponse): OfferResponse {
  const data = offer.toObject();
  const common = {id: String(offer._id), title: data.title, postDate: data.postDate, city: data.city,
    previewImage: data.previewImage, isPremium: data.isPremium, isFavorite: favorite, rating: data.rating,
    type: data.type, price: data.price, commentsCount: data.commentsCount};
  const extended = details ? {description: data.description, images: data.images, bedrooms: data.bedrooms,
    maxAdults: data.maxAdults, conveniences: data.conveniences, location: data.location,
    host} : {};
  return plainToInstance(OfferResponse, {...common, ...extended}, {excludeExtraneousValues: true});
}
