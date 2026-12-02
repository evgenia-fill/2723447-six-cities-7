import {Type} from 'class-transformer';
import {IsArray, ArrayMinSize, ArrayMaxSize, IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUrl, Length, Max, Min, ValidateNested} from 'class-validator';
import type {CityName, Convenience, HousingType} from '../../../types/offer.type.js';
import {CityValues, HousingValues, ConvenienceValues} from './create-offer.dto.js';
import {LocationDto} from './location.dto.js';

export class UpdateOfferDto {
  @IsOptional()
  @IsString()
  @Length(10, 100)
  public title?: string;

  @IsOptional()
  @IsString()
  @Length(20, 1024)
  public description?: string;

  @IsOptional()
  @IsDateString()
  public postDate?: string;

  @IsOptional()
  @IsEnum(CityValues)
  public city?: CityName;

  @IsOptional()
  @IsUrl({})
  public previewImage?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @IsUrl({}, {each: true})
  public images?: string[];

  @IsOptional()
  @IsBoolean()
  public isPremium?: boolean;

  @IsOptional()
  @IsEnum(HousingValues)
  public type?: HousingType;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(8)
  public bedrooms?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  public maxAdults?: number;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(100000)
  public price?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(ConvenienceValues, {each: true})
  public conveniences?: Convenience[];

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDto)
  public location?: LocationDto;
}
