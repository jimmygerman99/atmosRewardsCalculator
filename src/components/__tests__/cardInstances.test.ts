import { describe, expect, it } from 'vitest';
import { baseCardId, instanceNumber, nextInstanceKey } from '../CreditCardCalculator/cardInstances';

describe('Multiple accounts of the same card (CC-MULTI-01)', () => {
  it('keeps the first account on the plain id so older saved data still loads', () => {
    expect(nextInstanceKey([], 'summit')).toBe('summit');
    expect(baseCardId('summit')).toBe('summit');
    expect(instanceNumber('summit')).toBe(1);
  });

  it('numbers extra accounts and never reuses a number', () => {
    expect(nextInstanceKey(['summit'], 'summit')).toBe('summit#2');
    expect(nextInstanceKey(['summit', 'summit#2', 'ascent'], 'summit')).toBe('summit#3');
    expect(nextInstanceKey(['summit', 'summit#3'], 'summit')).toBe('summit#4');
    expect(baseCardId('summit#2')).toBe('summit');
    expect(instanceNumber('summit#2')).toBe(2);
  });
});
