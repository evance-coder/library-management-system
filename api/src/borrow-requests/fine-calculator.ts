const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Fine for a book returned after its due date.
 *
 * Returned on or before the due date: 0.
 * Otherwise every started 24 hours past the due date counts as one day late,
 * so 1 hour late is 1 day and 25 hours late is 2 days.
 * The result is rounded to 2 decimal places.
 */
export function calculateFine(dueDate: Date, returnDate: Date, ratePerDay: number): number {
  if (Number.isNaN(dueDate.getTime()) || Number.isNaN(returnDate.getTime())) {
    throw new RangeError('dueDate and returnDate must be valid dates');
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a number that is 0 or more');
  }

  const lateMs = returnDate.getTime() - dueDate.getTime();
  if (lateMs <= 0) return 0;

  const daysLate = Math.ceil(lateMs / MS_PER_DAY);
  return Math.round(daysLate * ratePerDay * 100) / 100;
}
