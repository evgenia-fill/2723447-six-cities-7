import {Type} from 'class-transformer';
import {IsArray, ArrayMinSize, ArrayMaxSize, IsBoolean, IsDateString, IsEnum, IsInt, IsString, IsUrl, Length, Max, Min, ValidateNested, IsMongoId, IsOptional} from 'class-validator';
import type {CityName, Convenience, HousingType} from '../../../types/offer.type.js';
import {LocationDto} from './location.dto.js';

export const CityValues = ['Paris', 'Cologne', 'Brussels', 'Amsterdam', 'Hamburg', 'Dusseldorf'];
export const HousingValues = ['apartment', 'room', 'house', 'hotel'];
export const ConvenienceValues = ['Breakfast', 'Air conditioning', 'Laptop friendly workspace', 'Baby seat', 'Washer', 'Towels', 'Fridge'];

export class CreateOfferDto {
  @IsString()
  @Length(10, 100)
  public title!: string;

  @IsString()
  @Length(20, 1024)
  public description!: string;

  @IsDateString()
  public postDate!: string;

  @IsEnum(CityValues)
  public city!: CityName;

  @IsUrl()
  public previewImage!: string;

  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @IsUrl({}, {each: true})
  public images!: string[];

  @IsBoolean()
  public isPremium!: boolean;

  @IsEnum(HousingValues)
  public type!: HousingType;

  @IsInt()
  @Min(1)
  @Max(8)
  public bedrooms!: number;

  @IsInt()
  @Min(1)
  @Max(10)
  public maxAdults!: number;

  @IsInt()
  @Min(100)
  @Max(100000)
  public price!: number;

  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(ConvenienceValues, {each: true})
  public conveniences!: Convenience[];

  @ValidateNested()
  @Type(() => LocationDto)
  public location!: LocationDto;

  @IsOptional()
  @IsMongoId()
  public hostId?: string;
}
