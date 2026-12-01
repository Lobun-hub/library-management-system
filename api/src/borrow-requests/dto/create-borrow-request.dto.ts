import { IsNotEmpty, IsString } from 'class-validator';

export class CreateBorrowRequestDto {
  @IsString()
  @IsNotEmpty()
  bookId!: string;
}
