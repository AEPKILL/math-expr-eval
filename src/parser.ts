import { getBinaryOperatorPrecedence } from './operators';
import type {
  Expression,
  IdentifierExpression,
  Literal,
  SpreadElement,
} from './type';

export class Parser {
  static parse(expression: string): Expression {
    return new Parser(expression).parse();
  }

  private pos = 0;
  private readonly input: string;

  constructor(input: string) {
    this.input = input;
  }

  parse(): Expression {
    this.skipWhitespace();
    const expr = this.parseExpression();
    this.skipWhitespace();
    if (this.pos < this.input.length) {
      this.throwError(`Unexpected token "${this.input[this.pos]}" at end of expression`);
    }
    return expr;
  }

  private parseExpression(): Expression {
    return this.parseBinaryExpression();
  }

  private parseBinaryExpression(minPrecedence = 0): Expression {
    this.skipWhitespace();
    let left = this.parseUnaryExpression();

    while (true) {
      this.skipWhitespace();

      const op = this.peekOperator();
      if (!op) {
        break;
      }

      const precedence = getBinaryOperatorPrecedence(op);

      if (precedence <= minPrecedence) {
        break;
      }

      this.pos += op.length;

      const right = this.parseBinaryExpression(precedence);

      left = { type: 'BinaryExpression', left, operator: op, right };
    }
    return left;
  }

  private peekOperator(): string | undefined {
    const c = this.input[this.pos];

    switch (c) {
      case '+':
      case '-':
      case '*':
      case '/':
      case '%':
      case '^':
      case '|':
      case '&':
        return c;
      case '<':
        if (this.input[this.pos + 1] === '<') {
          return '<<';
        }
        return undefined;
      case '>':
        if (this.input[this.pos + 1] === '>') {
          if (this.input[this.pos + 2] === '>') {
            return '>>>';
          }
          return '>>';
        }
        return undefined;
    }

    return undefined;
  }

  private parseUnaryExpression(): Expression {
    this.skipWhitespace();
    if (this.input.startsWith('...', this.pos)) {
      this.throwError(
        'Spread syntax (...) can only be used inside function call arguments.',
      );
    }
    if (
      this.input[this.pos] === '+' ||
      this.input[this.pos] === '-' ||
      this.input[this.pos] === '~'
    ) {
      const operator = this.input[this.pos] as '+' | '-' | '~';
      this.pos++;
      const argument = this.parseUnaryExpression();
      return { type: 'UnaryExpression', operator, argument };
    }

    return this.parseLeftHandSideExpression();
  }

  private parseLeftHandSideExpression(): Expression {
    let expr = this.parsePrimaryExpression();

    if (!expr) {
      this.throwError('Unexpected end of expression');
    }

    while (true) {
      this.skipWhitespace();
      const optional = this.input.startsWith('?.', this.pos);

      if (optional) {
        this.pos += 2; // consume '?.'
        if (this.input[this.pos] === '(') {
          // Optional CallExpression: expr?.()
          this.pos++; // consume '('
          const args = this.parseArguments();
          this.skipWhitespace();
          if (this.input[this.pos] !== ')') this.throwError("Expected ')'");
          this.pos++; // consume ')'
          expr = {
            type: 'CallExpression',
            callee: expr,
            arguments: args,
            optional: true,
          };
        } else if (this.input[this.pos] === '[') {
          // Optional MemberExpression: expr?.[prop]
          this.pos++; // consume '['
          this.skipWhitespace();
          const property = this.parseExpression();
          this.skipWhitespace();
          if (this.input[this.pos] !== ']') this.throwError("Expected ']'");
          this.pos++; // consume ']'
          expr = {
            type: 'MemberExpression',
            object: expr,
            property,
            computed: true,
            optional: true,
          };
        } else {
          // Optional MemberExpression: expr?.prop
          this.skipWhitespace();
          if (!this.isIdentifierStart(this.input[this.pos])) {
            this.throwError('Expected identifier after "?."');
          }
          const property = this.parseIdentifier();
          expr = {
            type: 'MemberExpression',
            object: expr,
            property,
            computed: false,
            optional: true,
          };
        }
      } else if (this.input[this.pos] === '(') {
        // CallExpression: expr(...)
        this.pos++; // consume '('
        const args = this.parseArguments();
        this.skipWhitespace();
        if (this.input[this.pos] !== ')') this.throwError("Expected ')'");
        this.pos++; // consume ')'
        expr = {
          type: 'CallExpression',
          callee: expr,
          arguments: args,
          optional: false,
        };
      } else if (this.input[this.pos] === '.') {
        // MemberExpression: expr.prop
        this.pos++; // consume '.'
        this.skipWhitespace();
        const property = this.parseIdentifier();
        expr = {
          type: 'MemberExpression',
          object: expr,
          property,
          computed: false,
          optional: false,
        };
      } else if (this.input[this.pos] === '[') {
        // MemberExpression: expr[prop]
        this.pos++; // consume '['
        this.skipWhitespace();
        const property = this.parseExpression();
        this.skipWhitespace();
        if (this.input[this.pos] !== ']') this.throwError("Expected ']'");
        this.pos++; // consume ']'
        expr = {
          type: 'MemberExpression',
          object: expr,
          property,
          computed: true,
          optional: false,
        };
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimaryExpression(): Expression | undefined {
    this.skipWhitespace();
    const char = this.input[this.pos];

    if ((char >= '0' && char <= '9') || char === '.') {
      return this.parseLiteral();
    }

    if (this.isIdentifierStart(char)) {
      return this.parseIdentifier();
    }

    if (char === '(') {
      this.pos++; // consume '('
      const expr = this.parseExpression();
      this.skipWhitespace();
      if (this.input[this.pos] !== ')') {
        this.throwError("Expected ')'");
      }
      this.pos++; // consume ')'
      return expr;
    }

    if (this.pos >= this.input.length) {
      return; // End of input, let caller decide if this is an error
    }

    this.throwError(`Unexpected character: ${char}`);
  }

  private parseArguments(): (Expression | SpreadElement)[] {
    const args: (Expression | SpreadElement)[] = [];
    this.skipWhitespace();
    if (this.input[this.pos] !== ')') {
      while (true) {
        this.skipWhitespace();
        if (this.input.startsWith('...', this.pos)) {
          this.pos += 3; // consume '...'
          args.push({
            type: 'SpreadElement',
            argument: this.parseExpression(),
          });
        } else {
          args.push(this.parseExpression());
        }
        this.skipWhitespace();
        if (this.input[this.pos] === ',') {
          this.pos++;
        } else {
          break; // let caller handle ')' or error
        }
      }
    }
    return args;
  }

  private parseIdentifier(): IdentifierExpression {
    const start = this.pos;
    while (
      this.pos < this.input.length &&
      this.isIdentifierPart(this.input[this.pos])
    ) {
      this.pos++;
    }
    const name = this.input.slice(start, this.pos);
    return { type: 'Identifier', name };
  }

  private parseLiteral(): Literal {
    const raw = this.readNumber();
    return { type: 'Literal', raw };
  }

  private readNumber(): string {
    const start = this.pos;
    const char = this.input[this.pos];
    const next = this.input[this.pos + 1];

    if (char === '0' && next && 'xobXOB'.includes(next)) {
      this.pos += 2; // consume '0x', '0o', '0b'
      const base = next.toLowerCase();
      let checker: (c: string) => boolean;
      if (base === 'x') {
        checker = (c) =>
          (c >= '0' && c <= '9') ||
          (c >= 'a' && c <= 'f') ||
          (c >= 'A' && c <= 'F');
      } else if (base === 'o') {
        checker = (c) => c >= '0' && c <= '7';
      } else {
        // 'b'
        checker = (c) => c === '0' || c === '1';
      }

      while (this.pos < this.input.length && checker(this.input[this.pos])) {
        this.pos++;
      }
    } else {
      // Standard number (decimal, float, scientific)
      while (
        this.pos < this.input.length &&
        this.isDigit(this.input[this.pos])
      ) {
        this.pos++;
      }
      // Float
      if (this.input[this.pos] === '.') {
        this.pos++;
        while (
          this.pos < this.input.length &&
          this.isDigit(this.input[this.pos])
        ) {
          this.pos++;
        }
        if (this.input[this.pos] === '.') {
          this.throwError('Invalid number format with multiple decimal points');
        }
      }
      // Scientific notation
      if (this.input[this.pos]?.toLowerCase() === 'e') {
        this.pos++;
        if (this.input[this.pos] === '+' || this.input[this.pos] === '-') {
          this.pos++;
        }
        while (
          this.pos < this.input.length &&
          this.isDigit(this.input[this.pos])
        ) {
          this.pos++;
        }
      }
    }

    // BigInt suffix
    if (this.input[this.pos] === 'n') {
      this.pos++;
    }

    return this.input.slice(start, this.pos);
  }

  private skipWhitespace() {
    while (this.pos < this.input.length) {
      const code = this.input.charCodeAt(this.pos);
      switch (code) {
        case 9: // \t
        case 10: // \n
        case 13: // \r
        case 32: // ' '
          this.pos++;
          break;
        default:
          return;
      }
    }
  }

  private isIdentifierStart(char: string): boolean {
    if (!char) return false;
    // simplified: letters, _, $
    return (
      (char >= 'a' && char <= 'z') ||
      (char >= 'A' && char <= 'Z') ||
      char === '_' ||
      char === '$'
    );
  }

  private isIdentifierPart(char: string): boolean {
    if (!char) return false;
    // simplified: letters, numbers, _, $
    return this.isIdentifierStart(char) || this.isDigit(char);
  }

  private isDigit(char: string): boolean {
    return char >= '0' && char <= '9';
  }

  private throwError(message: string): never {
    throw new Error(`${message} (at position ${this.pos})`);
  }
}
