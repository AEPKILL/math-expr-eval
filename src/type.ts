export type NodeType =
  | 'Identifier'
  | 'Literal'
  | 'MemberExpression'
  | 'UnaryExpression'
  | 'BinaryExpression'
  | 'CallExpression'
  | 'SpreadElement';

export interface BaseExpression {
  type: NodeType;
}

export interface IdentifierExpression extends BaseExpression {
  type: 'Identifier';
  name: string;
}

export interface Literal extends BaseExpression {
  type: 'Literal';
  raw: string;
}

export interface UnaryExpression extends BaseExpression {
  type: 'UnaryExpression';
  operator: '+' | '-' | '~';
  argument: Expression;
}

export interface BinaryExpression extends BaseExpression {
  type: 'BinaryExpression';
  operator: string;
  left: Expression;
  right: Expression;
}

export interface MemberExpression extends BaseExpression {
  type: 'MemberExpression';
  object: Expression;
  property: Expression;
  computed: boolean;
  optional: boolean;
}

export interface CallExpression extends BaseExpression {
  type: 'CallExpression';
  callee: Expression;
  arguments: (Expression | SpreadElement)[];
  optional: boolean;
}

export interface SpreadElement extends BaseExpression {
  type: 'SpreadElement';
  argument: Expression;
}

export type Expression =
  | IdentifierExpression
  | Literal
  | MemberExpression
  | UnaryExpression
  | BinaryExpression
  | CallExpression
  | SpreadElement;
