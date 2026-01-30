import { describe, expect, it } from 'vitest';
import { ValueObject } from './value-object.base.js';

interface TestProps {
  value: string;
  count: number;
}

class TestValueObject extends ValueObject<TestProps> {
  constructor(props: TestProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  get count(): number {
    return this.props.count;
  }
}

describe('ValueObject', () => {
  describe('immutability', () => {
    it('should be immutable', () => {
      const vo = new TestValueObject({ value: 'test', count: 1 });
      expect(() => {
        // @ts-expect-error Testing immutability at runtime
        vo.props.value = 'modified';
      }).toThrow();
    });
  });

  describe('equals', () => {
    it('should return true for equal values', () => {
      const vo1 = new TestValueObject({ value: 'test', count: 1 });
      const vo2 = new TestValueObject({ value: 'test', count: 1 });
      expect(vo1.equals(vo2)).toBe(true);
    });

    it('should return false for different values', () => {
      const vo1 = new TestValueObject({ value: 'test', count: 1 });
      const vo2 = new TestValueObject({ value: 'test', count: 2 });
      expect(vo1.equals(vo2)).toBe(false);
    });

    it('should return false for null', () => {
      const vo = new TestValueObject({ value: 'test', count: 1 });
      expect(vo.equals(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      const vo = new TestValueObject({ value: 'test', count: 1 });
      expect(vo.equals(undefined)).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return JSON representation', () => {
      const vo = new TestValueObject({ value: 'test', count: 1 });
      expect(vo.toString()).toBe('{"value":"test","count":1}');
    });
  });
});
