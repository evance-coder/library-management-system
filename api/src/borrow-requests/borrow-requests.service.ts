import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// A patron can't open a second request for a book that is still in progress.
const OPEN_STATUSES: BorrowStatus[] = [
  BorrowStatus.PENDING,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
];

const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  [BorrowStatus.PENDING]: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
  [BorrowStatus.APPROVED]: [BorrowStatus.BORROWED, BorrowStatus.REJECTED],
  [BorrowStatus.BORROWED]: [BorrowStatus.RETURNED],
  [BorrowStatus.RETURNED]: [],
  [BorrowStatus.REJECTED]: [],
};

const withBook = {
  book: { select: { id: true, title: true, author: true } },
} satisfies Prisma.BorrowRequestInclude;

const withBookAndUser = {
  ...withBook,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BorrowRequestInclude;

function readNumber(config: ConfigService, key: string, fallback: number): number {
  const raw = config.get<string>(key);
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

@Injectable()
export class BorrowRequestsService {
  private readonly finePerDay: number;
  private readonly loanDays: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.finePerDay = readNumber(config, 'FINE_RATE_PER_DAY', 0.5);
    this.loanDays = readNumber(config, 'LOAN_DAYS', 14);
  }

  // One request per book, created together or not at all.
  async create(userId: number, dto: CreateBorrowRequestDto) {
    const { bookIds } = dto;

    const found = await this.prisma.book.count({ where: { id: { in: bookIds } } });
    if (found !== bookIds.length) {
      throw new NotFoundException('One or more of those books do not exist');
    }

    const open = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: { in: bookIds }, status: { in: OPEN_STATUSES } },
      include: { book: { select: { title: true } } },
    });
    if (open) {
      throw new ConflictException(`You already have an open request for "${open.book.title}"`);
    }

    return this.prisma.$transaction(
      bookIds.map((bookId) =>
        this.prisma.borrowRequest.create({ data: { userId, bookId }, include: withBook }),
      ),
    );
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
      include: withBook,
    });
  }

  // Librarian view, optionally filtered by status.
  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : {},
      orderBy: { requestedAt: 'desc' },
      take: 200,
      include: withBookAndUser,
    });
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);

    if (!ALLOWED_TRANSITIONS[request.status].includes(dto.status)) {
      throw new BadRequestException(
        `A ${request.status.toLowerCase()} request cannot be changed to ${dto.status.toLowerCase()}`,
      );
    }
    if (dto.dueDate && dto.status !== BorrowStatus.BORROWED) {
      throw new BadRequestException('dueDate can only be set when marking a request as borrowed');
    }
    if (dto.returnedAt && dto.status !== BorrowStatus.RETURNED) {
      throw new BadRequestException('returnedAt can only be set when marking a request as returned');
    }

    if (dto.status === BorrowStatus.BORROWED) return this.checkOut(request.id, request.bookId, dto);
    if (dto.status === BorrowStatus.RETURNED) return this.checkIn(request, dto);

    return this.prisma.borrowRequest.update({
      where: { id },
      data: { status: dto.status },
      include: withBookAndUser,
    });
  }

  // Lending a book uses up a copy and starts the loan clock.
  private checkOut(id: number, bookId: number, dto: UpdateBorrowRequestDto) {
    const borrowedAt = new Date();
    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : new Date(borrowedAt.getTime() + this.loanDays * MS_PER_DAY);
    if (dueDate <= borrowedAt) throw new BadRequestException('dueDate must be in the future');

    return this.prisma.$transaction(async (tx) => {
      // The where clause makes "is a copy free?" and "take it" a single step.
      const { count } = await tx.book.updateMany({
        where: { id: bookId, copiesAvailable: { gt: 0 } },
        data: { copiesAvailable: { decrement: 1 } },
      });
      if (count === 0) throw new ConflictException('No copies of this book are available to lend');

      return tx.borrowRequest.update({
        where: { id },
        data: { status: BorrowStatus.BORROWED, borrowedAt, dueDate },
        include: withBookAndUser,
      });
    });
  }

  // Taking a book back frees the copy and charges a fine if it is late.
  private checkIn(
    request: { id: number; bookId: number; borrowedAt: Date | null; dueDate: Date | null },
    dto: UpdateBorrowRequestDto,
  ) {
    if (!request.borrowedAt || !request.dueDate) {
      throw new BadRequestException('This request has no due date to return against');
    }
    const returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
    if (returnedAt < request.borrowedAt) {
      throw new BadRequestException('The return date cannot be before the borrow date');
    }

    const fineAmount = calculateFine(request.dueDate, returnedAt, this.finePerDay);

    return this.prisma.$transaction(async (tx) => {
      await tx.book.update({
        where: { id: request.bookId },
        data: { copiesAvailable: { increment: 1 } },
      });
      return tx.borrowRequest.update({
        where: { id: request.id },
        data: { status: BorrowStatus.RETURNED, returnedAt, fineAmount },
        include: withBookAndUser,
      });
    });
  }
}
