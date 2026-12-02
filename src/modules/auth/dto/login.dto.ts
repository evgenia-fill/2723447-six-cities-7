import {IsEmail, IsString, IsNotEmpty} from 'class-validator';

export class LoginDto {
  @IsEmail()
  public email!: string;

  @IsString()
  @IsNotEmpty()
  public password!: string;
}
