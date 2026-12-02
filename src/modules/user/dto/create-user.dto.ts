import {IsBoolean, IsEmail, IsOptional, IsString, Length, Matches} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @Length(1, 15)
  public name!: string;

  @IsEmail()
  public email!: string;

  @IsOptional()
  @Matches(/^https?:\/\/.*\.(jpg|png)(?:\?.*)?$/i)
  public avatarUrl?: string;

  @IsString()
  @Length(6, 12)
  public password!: string;

  @IsBoolean()
  public isPro!: boolean;
}
