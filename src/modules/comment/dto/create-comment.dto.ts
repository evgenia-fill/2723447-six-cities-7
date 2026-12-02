import {IsInt, IsString, Length, Max, Min, IsMongoId, IsOptional} from 'class-validator';

export class CreateCommentDto {
  @IsString()
  @Length(5, 1024)
  public text!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  public rating!: number;

  @IsOptional()
  @IsMongoId()
  public authorId?: string;
}
