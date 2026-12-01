import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { BorrowStatus } from '../../generated/prisma/enums.js';

export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status!: BorrowStatus;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
