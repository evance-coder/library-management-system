import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  const due = new Date('2026-03-10T12:00:00Z');

  it('charges nothing when returned before the due date', () => {
    expect(calculateFine(due, new Date('2026-03-08T09:00:00Z'), 0.5)).toBe(0);
  });

  it('charges nothing when returned exactly at the due date', () => {
    expect(calculateFine(due, new Date(due), 0.5)).toBe(0);
  });

  it('charges per day for a late return', () => {
    // 3 days late at 0.50 a day
    expect(calculateFine(due, new Date('2026-03-13T12:00:00Z'), 0.5)).toBe(1.5);
  });

  it('counts a started day as a full day', () => {
    // 1 hour late is 1 day; 25 hours late is 2 days
    expect(calculateFine(due, new Date('2026-03-10T13:00:00Z'), 2)).toBe(2);
    expect(calculateFine(due, new Date('2026-03-11T13:00:00Z'), 2)).toBe(4);
  });

  it('rounds to two decimal places', () => {
    expect(calculateFine(due, new Date('2026-03-13T12:00:00Z'), 0.333)).toBe(1);
  });

  it('rejects a negative rate and invalid dates', () => {
    expect(() => calculateFine(due, new Date('2026-03-11T12:00:00Z'), -1)).toThrow(RangeError);
    expect(() => calculateFine(due, new Date('not a date'), 1)).toThrow(RangeError);
  });
});
