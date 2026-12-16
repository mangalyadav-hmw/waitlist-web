import { describe, expect, it } from 'vitest';
import {
  formatDisplayPeopleHeadline,
  formatJoinedLast24Hours,
  formatPeopleCount,
} from './peopleCount';

describe('formatPeopleCount', () => {
  it('uses singular for 1', () => {
    expect(formatPeopleCount(1)).toBe('1 person');
  });

  it('uses plural for 0 and 2+', () => {
    expect(formatPeopleCount(0)).toBe('0 people');
    expect(formatPeopleCount(2)).toBe('2 people');
  });
});

describe('formatDisplayPeopleHeadline', () => {
  it('rounds at 10k+', () => {
    expect(formatDisplayPeopleHeadline(12_847).text).toBe('12,000+ people');
    expect(formatDisplayPeopleHeadline(12_847).exact).toBe(12_847);
  });

  it('keeps exact below threshold', () => {
    expect(formatDisplayPeopleHeadline(500).text).toBe('500 people');
  });
});

describe('formatJoinedLast24Hours', () => {
  it('handles zero and plural', () => {
    expect(formatJoinedLast24Hours(0)).toContain('first');
    expect(formatJoinedLast24Hours(127)).toContain('127 people');
  });
});