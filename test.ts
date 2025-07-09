import {
  createCalculator,
  createEvaluator,
  type EvaluatorOptions,
} from './src';

const options: EvaluatorOptions<number> = {
  isComputable: (v): v is number => typeof v === 'number',
  toComputable: (v) => {
    if (typeof v === 'string') return Number.parseFloat(v);
    if (typeof v === 'number') return v;
    return NaN;
  },
  binaryOperators: {
    '+': (a, b) => a + b,
    '-': (a, b) => a - b,
    '*': (a, b) => a * b,
    '/': (a, b) => a / b,
    '%': (a, b) => a % b,
    '**': (a, b) => a ** b,
    '<<': (a, b) => a << b,
    '>>': (a, b) => a >> b,
    '>>>': (a, b) => a >>> b,
    '|': (a, b) => a | b,
    '&': (a, b) => a & b,
    '^': (a, b) => a ^ b,
  },
  unaryOperators: {
    '+': (a) => a, // Identity function
    '-': (a) => -a,
    '~': (a) => ~a,
  },
};
const calc = createCalculator<number>(options);
const evaluator = createEvaluator<number>(options);

// console.log(calc`33[${'toFixed'}]`);
