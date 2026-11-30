import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BorrowStatus, Role } from '@prisma/client';
import { Request } from 'express';
import { AuthUser } from '../auth/auth-user.interface';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

type AuthedRequest = Request & { user: AuthUser };

// Everything here needs a login; routes with @Roles also need that role.
@Controller('borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly borrowRequests: BorrowRequestsService) {}

  // Patron: request the books on their reading list.
  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateBorrowRequestDto) {
    return this.borrowRequests.create(req.user.id, dto);
  }

  // Patron: their own requests.
  @Get('mine')
  findMine(@Req() req: AuthedRequest) {
    return this.borrowRequests.findMine(req.user.id);
  }

  // Librarian: every request, optionally ?status=PENDING.
  @Get()
  @Roles(Role.LIBRARIAN)
  findAll(@Query('status') status?: string) {
    if (status && !Object.values(BorrowStatus).includes(status as BorrowStatus)) {
      throw new BadRequestException(`status must be one of ${Object.values(BorrowStatus).join(', ')}`);
    }
    return this.borrowRequests.findAll(status as BorrowStatus | undefined);
  }

  // Librarian: approve, reject, check out or check in (fine calculated on late returns).
  @Patch(':id')
  @Roles(Role.LIBRARIAN)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBorrowRequestDto) {
    return this.borrowRequests.update(id, dto);
  }
}
