import { BorrowStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';

export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status: BorrowStatus;

  // Optional custom due date, only when marking a request BORROWED.
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  // Optional return time, only when marking a request RETURNED. Defaults to now.
  @IsOptional()
  @IsDateString()
  returnedAt?: string;
}
