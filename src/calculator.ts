import { createEvaluator, type EvaluatorOptions } from './evaluator';

export function createCalculator<Computable>(
  options: EvaluatorOptions<Computable>,
) {
  const { toComputable, isComputable } = options;
  const evaluate = createEvaluator(options);
  const randomPrefix = Math.random().toString(36).substring(2, 15);

  return (
    strings: TemplateStringsArray,
    ...values: Array<string | number | undefined | null | Computable>
  ): Computable => {
    const scope: Record<string, Computable> = Object.create(null);
    const expression = strings.reduce((acc, str, i) => {
      if (i < values.length) {
        // 避免变量冲突 & 避免表达式攻击
        const varName = `_var_${randomPrefix}_${i}_`;
        scope[varName] = isComputable(values[i])
          ? values[i]
          : toComputable(values[i]);
        return acc + str + varName;
      }
      return acc + str;
    }, '');

    return evaluate(expression, scope);
  };
}
