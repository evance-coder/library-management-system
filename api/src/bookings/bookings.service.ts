import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const GRACE_MS = 60_000; // lets someone book "right now" without a clock-skew error

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (end <= start) throw new BadRequestException('End time must be after the start time');
    if (start.getTime() < Date.now() - GRACE_MS) {
      throw new BadRequestException('Start time must be in the future');
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    try {
      // Serializable makes the check and the insert behave as one step, so two
      // people booking the same slot at once cannot both succeed.
      return await this.prisma.$transaction(
        async (tx) => {
          // Two bookings overlap when each starts before the other ends.
          const clash = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              status: BookingStatus.CONFIRMED,
              startTime: { lt: end },
              endTime: { gt: start },
            },
          });
          if (clash) {
            throw new ConflictException(
              'That space is already booked for part of this time. Pick another time or space.',
            );
          }

          return tx.booking.create({
            data: { spaceId: dto.spaceId, userId, startTime: start, endTime: end },
            include: { space: true },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (e) {
      // P2034: the database rolled back one of two competing bookings.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2034') {
        throw new ConflictException('That slot was just taken. Please try again.');
      }
      throw e;
    }
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { startTime: 'desc' },
      include: { space: true },
    });
  }

  // Librarian view of every booking.
  findAll() {
    return this.prisma.booking.findMany({
      orderBy: { startTime: 'desc' },
      take: 200,
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }
}
