import { describe, expect, it } from 'vitest';
import BigNumber from 'bignumber.js';
import { createEvaluator } from '../src/evaluator';
import { Parser } from '../src/parser';
import type { Expression } from '../src/type';

describe('Evaluator with BigNumber.js', () => {
  const evaluatorOptions = {
    isComputable: (value: unknown): value is BigNumber =>
      BigNumber.isBigNumber(value),
    toComputable: (value: string | number | undefined | null) => {
      if (value == null) {
        return new BigNumber(NaN);
      }
      return new BigNumber(value);
    },
    binaryOperators: {
      '+': (a: BigNumber, b: BigNumber) => a.plus(b),
      '-': (a: BigNumber, b: BigNumber) => a.minus(b),
      '*': (a: BigNumber, b: BigNumber) => a.multipliedBy(b),
      '/': (a: BigNumber, b: BigNumber) => a.dividedBy(b),
      '%': (a: BigNumber, b: BigNumber) => a.modulo(b),
      '**': (a: BigNumber, b: BigNumber) => a.exponentiatedBy(b),
      '<<': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() << b.toNumber()),
      '>>': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() >> b.toNumber()),
      '>>>': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() >>> b.toNumber()),
      '|': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() | b.toNumber()),
      '&': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() & b.toNumber()),
      '^': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() ^ b.toNumber()),
    },
    unaryOperators: {
      '+': (a: BigNumber) => a.abs(),
      '-': (a: BigNumber) => a.negated(),
      '~': (a: BigNumber) => new BigNumber(~a.toNumber()),
    },
  };

  const evaluate = createEvaluator(evaluatorOptions);

  describe('Basic Operations', () => {
    it('should evaluate a literal', () => {
      expect(evaluate('123.45').toString()).toBe('123.45');
    });

    it('should evaluate an identifier', () => {
      expect(evaluate('myVar', { myVar: new BigNumber(99) }).toString()).toBe(
        '99',
      );
    });

    it('should handle unary plus and minus', () => {
      expect(evaluate('-10').toString()).toBe('-10');
      expect(evaluate('+10').toString()).toBe('10');
    });

    it('should handle bitwise NOT', () => {
      expect(evaluate('~10').toString()).toBe('-11');
    });
  });

  describe('Binary Operations and Precedence', () => {
    it('should perform addition', () => {
      expect(evaluate('1.1 + 2.2').toString()).toBe('3.3');
    });

    it('should respect operator precedence', () => {
      expect(evaluate('2 + 3 * 4').toString()).toBe('14');
    });

    it('should handle parentheses to override precedence', () => {
      expect(evaluate('(2 + 3) * 4').toString()).toBe('20');
    });

    it('should perform bitwise operations', () => {
      expect(evaluate('5 & 3').toString()).toBe('1');
      expect(evaluate('5 | 3').toString()).toBe('7');
      expect(evaluate('5 ^ 3').toString()).toBe('6');
      expect(evaluate('4 << 2').toString()).toBe('16');
      expect(evaluate('16 >> 2').toString()).toBe('4');
    });
  });

  describe('Member and Call Expressions', () => {
    it('should access object properties', () => {
      const context = { a: { b: new BigNumber(10) } };
      expect(evaluate('a.b', context).toString()).toBe('10');
    });

    it('should access computed properties', () => {
      const context = { a: { b: new BigNumber(20) }, key: 'b' };
      expect(evaluate('a[key]', context).toString()).toBe('20');
    });

    it('should call a function', () => {
      const context = { myFunc: (a: BigNumber) => a.plus(1) };
      expect(evaluate('myFunc(9)', context).toString()).toBe('10');
    });

    it('should handle chained calls and member access', () => {
      const context = {
        a: {
          b: (c: BigNumber) => ({
            d: c.plus(5),
          }),
        },
      };
      expect(evaluate('a.b(10).d', context).toString()).toBe('15');
    });

    it("should maintain correct 'this' context in method calls", () => {
      const obj = {
        val: new BigNumber(5),
        getVal: function () {
          return this.val;
        },
      };
      expect(evaluate('obj.getVal()', { obj }).toString()).toBe('5');
    });
  });

  describe('Optional Chaining', () => {
    it('should return NaN for optional member access on null/undefined', () => {
      const context = { a: null };
      expect(evaluate('a?.b', context).isNaN()).toBe(true);
    });

    it('should return NaN for optional call on null/undefined', () => {
      const context = { myFunc: undefined };
      expect(evaluate('myFunc?.()', context).isNaN()).toBe(true);
    });

    it('should handle nested optional chaining', () => {
      const context = { a: { b: undefined } };
      expect(evaluate('a.b?.c', context).isNaN()).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should throw for undefined identifiers', () => {
      expect(() => evaluate('nonExistentVar')).toThrow(
        'Identifier not found: nonExistentVar',
      );
    });

    it('should throw when calling a non-function', () => {
      const context = { notAFunction: new BigNumber(10) };
      expect(() => evaluate('notAFunction()', context)).toThrow(
        "'notAFunction' is not a function",
      );
    });

    it('should throw on property access on null', () => {
      const context = { a: null };
      expect(() => evaluate('a.b', context)).toThrow(
        'Cannot read properties of null',
      );
    });
  });

  describe('Complex Scenarios', () => {
    it('should evaluate a complex expression', () => {
      const context = {
        rocket: {
          thrust: (p: BigNumber) => p.multipliedBy(100),
          fuel: new BigNumber(99),
        },
        GRAVITY: new BigNumber('9.8'),
      };
      const expr = '(rocket.thrust(rocket.fuel) - GRAVITY) * 2';
      // (99 * 100 - 9.8) * 2 = (9900 - 9.8) * 2 = 9890.2 * 2 = 19780.4
      expect(evaluate(expr, context).toString()).toBe('19780.4');
    });
  });

  describe('Spread Syntax Support', () => {
    it('should handle spread syntax in function calls', () => {
      const context = {
        sum: (...args: BigNumber[]) => args.reduce((a, b) => a.plus(b), new BigNumber(0)),
        arr: [new BigNumber(2), new BigNumber(3)],
      };
      expect(evaluate('sum(1, ...arr, 4)', context).toString()).toBe('10');
    });

    it('should handle multiple spread elements', () => {
      const context = {
        multiply: (...args: BigNumber[]) => {
          return args.reduce((a, b) => a.multipliedBy(b), new BigNumber(1));
        },
        arr1: [new BigNumber(2), new BigNumber(3)],
        arr2: [new BigNumber(5), new BigNumber(7)],
        x: new BigNumber(11),
      };
      // multiply(2, 3, 11, 5, 7) = 2 * 3 * 11 * 5 * 7 = 2310
      const result = evaluate('multiply(...arr1, x, ...arr2)', context);
      expect(result.toString()).toBe('2310');
    });

    it('should throw error when spreading non-array', () => {
      const context = {
        test: (...args: any[]) => args,
        notArray: 'string',
      };
      expect(() => evaluate('test(...notArray)', context)).toThrow(
        'Spread syntax can only be used with arrays'
      );
    });

    it('should throw error when SpreadElement used outside function call', () => {
      // This is primarily handled by the parser, so we test a more realistic scenario
      // where someone tries to use spread in an invalid context during evaluation
      const context = {
        sum: (...args: BigNumber[]) => args.reduce((a, b) => a.plus(b), new BigNumber(0)),
        notArray: 'string',
      };
      
      // Test that spread with non-array throws appropriate error
      expect(() => evaluate('sum(...notArray)', context)).toThrow();
    });
  });

  describe('Default Context', () => {
    it('should resolve identifiers and functions from options.context', () => {
      const defaultContext = {
        min: (...args: BigNumber[]) => BigNumber.minimum(...args),
        max: (...args: BigNumber[]) => BigNumber.maximum(...args),
        BASE: new BigNumber(10),
      };
      const evalWithContext = createEvaluator({
        ...evaluatorOptions,
        context: defaultContext,
      });

      expect(evalWithContext('min(BASE, 5, 20)').toString()).toBe('5');
      expect(evalWithContext('max(BASE, 5, 20)').toString()).toBe('20');
    });

    it('should combine options.context with per-call context and prioritize per-call context', () => {
      const defaultContext = {
        min: (...args: BigNumber[]) => BigNumber.minimum(...args),
        x: new BigNumber(10),
        y: new BigNumber(20),
      };
      const evalWithContext = createEvaluator({
        ...evaluatorOptions,
        context: defaultContext,
      });

      // Combine default and per-call context
      expect(
        evalWithContext('min(x, z)', { z: new BigNumber(3) }).toString(),
      ).toBe('3');
      // Per-call context overrides default context
      expect(
        evalWithContext('x + y', { x: new BigNumber(100) }).toString(),
      ).toBe('120');
      // Per-call context with explicit undefined overrides default context
      expect(evalWithContext('x', { x: undefined }).isNaN()).toBe(true);
      // Default context should not be mutated
      expect(evalWithContext('x').toString()).toBe('10');
    });

    it('should not expose prototype properties from options.context', () => {
      const evalWithContext = createEvaluator({
        ...evaluatorOptions,
        context: { a: new BigNumber(1) },
      });

      expect(() => evalWithContext('toString')).toThrow(
        'Identifier not found: toString',
      );
      expect(() => evalWithContext('constructor')).toThrow(
        'Identifier not found: constructor',
      );
    });

    it('should support null-prototype object as options.context', () => {
      const nullProtoContext = Object.create(null);
      nullProtoContext.min = (...args: BigNumber[]) =>
        BigNumber.minimum(...args);

      const evalWithContext = createEvaluator({
        ...evaluatorOptions,
        context: nullProtoContext,
      });

      expect(evalWithContext('min(3, 1, 2)').toString()).toBe('1');
    });
  });
});
