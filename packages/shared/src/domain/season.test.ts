import { seasonDaysLeft } from './season';

describe('seasonDaysLeft', () => {
  it.each([
    ['2026-12-28', 83],
    ['2027-03-19', 2],
    ['2027-03-20', 1],
    ['2027-03-21', null],
    ['2027-06-01', null],
  ])('el %s → %s', (today, days) => {
    expect(seasonDaysLeft(today, '2027-03-20')).toBe(days);
  });
});
