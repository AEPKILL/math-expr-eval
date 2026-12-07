import { Parser } from './parser';
import type { Expression } from './type';

export interface EvaluatorOptions<Computable> {
  isComputable: (value: unknown) => value is Computable;
  cacheExpression?: boolean;
  /**
   * 将任何值转换成高精度类型，请特别注意处理 null 和 undefined 的情况
   */
  toComputable: (value: string | number | undefined | null) => Computable;
  /**
   * 默认求值上下文，可在表达式中直接访问其中的函数、变量或对象。
   * 调用 evaluate 时传入的 context 优先级高于此默认上下文。
   */
  // biome-ignore lint/suspicious/noExplicitAny: context can hold arbitrary user-defined functions, objects, or values
  context?: Record<string, any>;
  binaryOperators: {
    '+': (a: Computable, b: Computable) => Computable;
    '-': (a: Computable, b: Computable) => Computable;
    '*': (a: Computable, b: Computable) => Computable;
    '/': (a: Computable, b: Computable) => Computable;
    '%': (a: Computable, b: Computable) => Computable;
    '**': (a: Computable, b: Computable) => Computable;
    '<<': (a: Computable, b: Computable) => Computable;
    '>>': (a: Computable, b: Computable) => Computable;
    '>>>': (a: Computable, b: Computable) => Computable;
    '|': (a: Computable, b: Computable) => Computable;
    '&': (a: Computable, b: Computable) => Computable;
    '^': (a: Computable, b: Computable) => Computable;
  };
  unaryOperators: {
    '+': (a: Computable) => Computable;
    '-': (a: Computable) => Computable;
    '~': (a: Computable) => Computable;
  };
}

export function createEvaluator<Computable>(
  options: EvaluatorOptions<Computable>,
) {
  const {
    isComputable,
    toComputable,
    binaryOperators,
    unaryOperators,
    cacheExpression,
    context: defaultContext,
  } = options;

  // biome-ignore lint/suspicious/noExplicitAny: <>
  function walk(node: Expression, context: Record<string, any>): any {
    switch (node.type) {
      case 'Literal':
        return toComputable(node.raw);

      case 'Identifier':
        if (
          context &&
          // biome-ignore lint/suspicious/noPrototypeBuiltins: we need to check if the property exists
          Object.prototype.hasOwnProperty.call(context, node.name)
        ) {
          return context[node.name];
        }
        if (
          defaultContext &&
          // biome-ignore lint/suspicious/noPrototypeBuiltins: we need to check if the property exists
          Object.prototype.hasOwnProperty.call(defaultContext, node.name)
        ) {
          return defaultContext[node.name];
        }
        throw new Error(`Identifier not found: ${node.name}`);

      case 'UnaryExpression': {
        const argument = walk(node.argument, context);
        if (!isComputable(argument)) {
          throw new Error('Argument of unary expression is not computable');
        }
        const opFunc = unaryOperators[node.operator];
        return opFunc(argument);
      }

      case 'BinaryExpression': {
        const left = walk(node.left, context);
        const right = walk(node.right, context);
        if (!isComputable(left) || !isComputable(right)) {
          throw new Error('Operands of binary expression are not computable');
        }
        const opFunc =
          binaryOperators[node.operator as keyof typeof binaryOperators];
        if (!opFunc) {
          throw new Error(`Unsupported binary operator: ${node.operator}`);
        }
        return opFunc(left, right);
      }

      case 'CallExpression': {
        // 处理参数，包括 spread 元素
        // biome-ignore lint/suspicious/noExplicitAny: <explanation>
        const args: any[] = [];
        for (const arg of node.arguments) {
          if (arg.type === 'SpreadElement') {
            const spreadValue = walk(arg.argument, context);
            if (Array.isArray(spreadValue)) {
              args.push(...spreadValue);
            } else {
              throw new Error('Spread syntax can only be used with arrays');
            }
          } else {
            args.push(walk(arg, context));
          }
        }

        // biome-ignore lint/complexity/noBannedTypes: <explanation>
        let func: undefined | Function;
        // biome-ignore lint/suspicious/noExplicitAny: <explanation>
        let obj: undefined | Record<string, any>;
        let propertyName: string | undefined;

        if (node.callee.type === 'MemberExpression') {
          obj = walk(node.callee.object, context);
          if (node.callee.optional && obj == null) {
            return toComputable(undefined);
          }
          if (node.callee.computed) {
            propertyName = walk(node.callee.property, context);
          } else if (node.callee.property.type === 'Identifier') {
            propertyName = node.callee.property.name;
          }
          func = propertyName !== undefined ? obj?.[propertyName] : undefined;
        } else {
          func = walk(node.callee, context);
        }

        if (node.optional && func == null) {
          return toComputable(undefined);
        }

        if (typeof func !== 'function') {
          let calleeName = 'expression';
          if (node.callee.type === 'Identifier') {
            calleeName = node.callee.name;
          } else if (propertyName) {
            calleeName = propertyName.toString();
          }
          throw new Error(`'${calleeName}' is not a function`);
        }

        return func.apply(obj, args);
      }

      case 'MemberExpression': {
        const object = walk(node.object, context);
        if (node.optional && object == null) {
          return toComputable(undefined);
        }
        if (object == null) {
          throw new Error(
            `Cannot read properties of ${object === null ? 'null' : 'undefined'}`,
          );
        }

        let propertyName: string;
        if (node.computed) {
          propertyName = walk(node.property, context);
        } else if (node.property.type === 'Identifier') {
          propertyName = node.property.name;
        } else {
          // This path should be impossible if parser is correct.
          throw new Error('Internal Error: Invalid MemberExpression');
        }

        return object[propertyName];
      }

      case 'SpreadElement':
        throw new Error(
          'SpreadElement can only be used inside function call arguments',
        );
    }
  }

  const astCache = new Map<string, Expression>();

  function getExpressionAst(expression: string): Expression {
    if (!cacheExpression) return Parser.parse(expression);

    const cachedAst = astCache.get(expression);
    if (cachedAst) return cachedAst;

    const ast = Parser.parse(expression);
    astCache.set(expression, ast);
    return ast;
  }

  // 期望 evaluate 的返回值是 Computable 类型，但是有些
  return function evaluate(
    expression: string,
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    context: Record<string, any> = {},
  ): Computable {
    const result = walk(getExpressionAst(expression), context);
    // 只有当结果不是 Computable 类型且是基本类型时才转换
    if (isComputable(result)) {
      return result;
    }

    if (typeof result === 'object' || typeof result === 'function') {
      console.warn(
        `[Evaluator] The result of expression ${expression} is not computable, but it is a ${typeof result}, it will be converted to ${toComputable(result)}.`,
      );
    }
    // 对于基本类型（string, number, null, undefined），使用 toComputable 转换
    return toComputable(result);
  };
}
