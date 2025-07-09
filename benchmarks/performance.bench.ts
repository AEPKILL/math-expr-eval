import { bench, describe } from 'vitest';
import BigNumber from 'bignumber.js';
import { createEvaluator, createCalculator } from '../src';
import { Parser } from '../src/parser';

// ========================
// 测试数据和配置
// ========================

// BigNumber.js 配置
const bigNumberEvaluatorOptions = {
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
    '+': (a: BigNumber) => a,
    '-': (a: BigNumber) => a.negated(),
    '~': (a: BigNumber) => new BigNumber(~a.toNumber()),
  },
};

// 原生 number 配置
const numberEvaluatorOptions = {
  isComputable: (v: unknown): v is number => typeof v === 'number',
  toComputable: (v: string | number | undefined | null) => {
    if (typeof v === 'string') return Number.parseFloat(v);
    if (typeof v === 'number') return v;
    return 0;
  },
  binaryOperators: {
    '+': (a: number, b: number) => a + b,
    '-': (a: number, b: number) => a - b,
    '*': (a: number, b: number) => a * b,
    '/': (a: number, b: number) => a / b,
    '%': (a: number, b: number) => a % b,
    '**': (a: number, b: number) => a ** b,
    '<<': (a: number, b: number) => a << b,
    '>>': (a: number, b: number) => a >> b,
    '>>>': (a: number, b: number) => a >>> b,
    '|': (a: number, b: number) => a | b,
    '&': (a: number, b: number) => a & b,
    '^': (a: number, b: number) => a ^ b,
  },
  unaryOperators: {
    '+': (a: number) => +a,
    '-': (a: number) => -a,
    '~': (a: number) => ~a,
  },
};

// 创建求值器实例
const bigNumberEvaluator = createEvaluator(bigNumberEvaluatorOptions);
const numberEvaluator = createEvaluator(numberEvaluatorOptions);
const numberCalculator = createCalculator(numberEvaluatorOptions);

// 测试表达式（按复杂度分级）
const expressions = {
  // 简单表达式
  simple: [
    '1 + 2',
    '10 * 5',
    '100 / 4',
    '7 - 3',
  ],
  // 中等复杂度
  medium: [
    '(10 + 5) * 2 - 8',
    '2 ** 3 + 4 * 5',
    '100 / (5 + 5) + 20',
    '((15 + 5) * 2) / 4',
  ],
  // 高复杂度
  complex: [
    '((10 + 5) * (20 - 8)) / (3 + 1) + 100',
    '2 ** (3 + 1) * (5 + 3) - (10 / 2)',
    '(((100 + 200) * 3) / 15) + ((50 - 25) * 2)',
    '((a + b) * c - d) / (e + f) ** 2',
  ],
  // 超高复杂度（深度嵌套）
  veryComplex: [
    '((((a + b) * c) - d) / ((e + f) * g)) + (((h - i) / j) * ((k + l) / m))',
    '((data.x + data.y) * calc.multiply(2, 3)) / (math.sqrt(16) + helper.add(5, 10))',
  ],
};

// 测试上下文数据
const simpleContext = {
  a: 10, b: 20, c: 5, d: 2, e: 3, f: 7, g: 4, h: 15, i: 8, j: 2, k: 12, l: 3, m: 6, data: { x: 100, y: 200 },
  calc: {
    multiply: (a: number, b: number) => a * b,
    divide: (a: number, b: number) => a / b,
  },
  math: {
    sqrt: (n: number) => Math.sqrt(n),
    pow: (base: number, exp: number) => Math.pow(base, exp),
  },
};

const bigNumberContext = {
  a: new BigNumber(10), b: new BigNumber(20), c: new BigNumber(5), 
  d: new BigNumber(2), e: new BigNumber(3), f: new BigNumber(7), 
  g: new BigNumber(4), h: new BigNumber(15), i: new BigNumber(8), 
  j: new BigNumber(2), k: new BigNumber(12), l: new BigNumber(3), m: new BigNumber(6),
  data: { x: new BigNumber(100), y: new BigNumber(200) },
  calc: {
    multiply: (a: BigNumber, b: BigNumber) => a.multipliedBy(b),
    divide: (a: BigNumber, b: BigNumber) => a.dividedBy(b),
  },
  math: {
    sqrt: (n: BigNumber) => new BigNumber(Math.sqrt(n.toNumber())),
    pow: (base: BigNumber, exp: BigNumber) => base.exponentiatedBy(exp),
  },
};

const complexContext = {
  data: { x: 100, y: 200 },
  calc: {
    multiply: (a: number, b: number) => a * b,
    divide: (a: number, b: number) => a / b,
  },
  math: {
    sqrt: (n: number) => Math.sqrt(n),
    pow: (base: number, exp: number) => Math.pow(base, exp),
  },
  helper: {
    add: (a: number, b: number) => a + b,
    subtract: (a: number, b: number) => a - b,
  },
};

const complexBigNumberContext = {
  data: { x: new BigNumber(100), y: new BigNumber(200) },
  calc: {
    multiply: (a: BigNumber, b: BigNumber) => a.multipliedBy(b),
    divide: (a: BigNumber, b: BigNumber) => a.dividedBy(b),
  },
  math: {
    sqrt: (n: BigNumber) => new BigNumber(Math.sqrt(n.toNumber())),
    pow: (base: BigNumber, exp: BigNumber) => base.exponentiatedBy(exp),
  },
  helper: {
    add: (a: BigNumber, b: BigNumber) => a.plus(b),
    subtract: (a: BigNumber, b: BigNumber) => a.minus(b),
  },
};

// ========================
// 基准测试
// ========================

describe('解析器性能基准测试', () => {
  bench('简单表达式解析', () => {
    for (const expr of expressions.simple) {
      const parser = new Parser(expr);
      parser.parse();
    }
  });

  bench('中等复杂度表达式解析', () => {
    for (const expr of expressions.medium) {
      const parser = new Parser(expr);
      parser.parse();
    }
  });

  bench('高复杂度表达式解析', () => {
    for (const expr of expressions.complex) {
      const parser = new Parser(expr);
      parser.parse();
    }
  });

  bench('超高复杂度表达式解析', () => {
    for (const expr of expressions.veryComplex) {
      const parser = new Parser(expr);
      parser.parse();
    }
  });
});

describe('数值类型性能对比 - 简单表达式', () => {
  bench('原生 number - 简单算术', () => {
    for (const expr of expressions.simple) {
      numberEvaluator(expr);
    }
  });

  bench('BigNumber.js - 简单算术', () => {
    for (const expr of expressions.simple) {
      bigNumberEvaluator(expr);
    }
  });
});

describe('数值类型性能对比 - 中等复杂度', () => {
  bench('原生 number - 中等复杂度', () => {
    for (const expr of expressions.medium) {
      numberEvaluator(expr);
    }
  });

  bench('BigNumber.js - 中等复杂度', () => {
    for (const expr of expressions.medium) {
      bigNumberEvaluator(expr);
    }
  });
});

describe('数值类型性能对比 - 高复杂度（含变量）', () => {
  bench('原生 number - 高复杂度', () => {
    for (const expr of expressions.complex) {
      numberEvaluator(expr, simpleContext);
    }
  });

  bench('BigNumber.js - 高复杂度', () => {
    for (const expr of expressions.complex) {
      bigNumberEvaluator(expr, bigNumberContext);
    }
  });
});

describe('函数调用和对象访问性能', () => {
  const objectAccessExpr = 'data.x + data.y';
  const functionCallExpr = 'calc.multiply(data.x, data.y)';
  const complexFunctionExpr = 'math.sqrt(calc.multiply(data.x, data.y)) + helper.add(10, 20)';

  bench('原生 number - 对象属性访问', () => {
    for (let i = 0; i < 1000; i++) {
      numberEvaluator(objectAccessExpr, complexContext);
    }
  });

  bench('BigNumber.js - 对象属性访问', () => {
    for (let i = 0; i < 1000; i++) {
      bigNumberEvaluator(objectAccessExpr, complexBigNumberContext);
    }
  });

  bench('原生 number - 函数调用', () => {
    for (let i = 0; i < 1000; i++) {
      numberEvaluator(functionCallExpr, complexContext);
    }
  });

  bench('BigNumber.js - 函数调用', () => {
    for (let i = 0; i < 1000; i++) {
      bigNumberEvaluator(functionCallExpr, complexBigNumberContext);
    }
  });

  bench('原生 number - 复杂函数调用链', () => {
    for (let i = 0; i < 1000; i++) {
      numberEvaluator(complexFunctionExpr, complexContext);
    }
  });

  bench('BigNumber.js - 复杂函数调用链', () => {
    for (let i = 0; i < 1000; i++) {
      bigNumberEvaluator(complexFunctionExpr, complexBigNumberContext);
    }
  });
});

describe('Calculator API 性能测试', () => {
  bench('Calculator 模板字符串 API', () => {
    const a = 10;
    const b = 20;
    const c = 5;
    
    for (let i = 0; i < 1000; i++) {
      numberCalculator`${a} + ${b} * ${c}`;
      numberCalculator`(${a} + ${b}) / ${c}`;
      numberCalculator`${a} ** 2 + ${b} ** 2`;
    }
  });

  bench('传统 Evaluator API（同等表达式）', () => {
    const context = { a: 10, b: 20, c: 5 };
    
    for (let i = 0; i < 1000; i++) {
      numberEvaluator('a + b * c', context);
      numberEvaluator('(a + b) / c', context);
      numberEvaluator('a ** 2 + b ** 2', context);
    }
  });
});

describe('大量重复计算性能测试', () => {
  const expr = '(a + b) * c - d / e';
  
  bench('原生 number - 1万次相同表达式计算', () => {
    for (let i = 0; i < 10000; i++) {
      numberEvaluator(expr, simpleContext);
    }
  });

  bench('BigNumber.js - 1万次相同表达式计算', () => {
    for (let i = 0; i < 10000; i++) {
      bigNumberEvaluator(expr, bigNumberContext);
    }
  });
});

describe('解析 vs 求值性能分离测试', () => {
  const complexExpr = expressions.veryComplex[0];
  
  bench('仅解析性能（复杂表达式）', () => {
    for (let i = 0; i < 1000; i++) {
      const parser = new Parser(complexExpr);
      parser.parse();
    }
  });

  bench('完整求值性能（包含解析+求值）', () => {
    for (let i = 0; i < 1000; i++) {
      numberEvaluator(complexExpr, simpleContext);
    }
  });
});

describe('内存使用和垃圾回收压力测试', () => {
  bench('大量小对象创建（BigNumber）', () => {
    const results: BigNumber[] = [];
    for (let i = 0; i < 1000; i++) {
      const result = bigNumberEvaluator('a + b * c', bigNumberContext);
      results.push(result);
    }
    // 强制垃圾回收测试
    results.length = 0;
  });

  bench('大量小对象创建（number）', () => {
    const results: number[] = [];
    for (let i = 0; i < 1000; i++) {
      const result = numberEvaluator('a + b * c', simpleContext);
      results.push(result);
    }
    // 强制垃圾回收测试
    results.length = 0;
  });
}); 