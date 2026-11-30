import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { AuthUser } from '../auth/auth-user.interface';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

type AuthedRequest = Request & { user: AuthUser };

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  // Any logged-in user: book a space for themselves.
  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateBookingDto) {
    return this.bookings.create(req.user.id, dto);
  }

  // Any logged-in user: their own bookings.
  @Get('mine')
  findMine(@Req() req: AuthedRequest) {
    return this.bookings.findMine(req.user.id);
  }

  // Librarian: all bookings.
  @Get()
  @Roles(Role.LIBRARIAN)
  findAll() {
    return this.bookings.findAll();
  }
}
