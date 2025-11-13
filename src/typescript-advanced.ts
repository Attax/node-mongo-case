/**
 * TypeScript高级特性示例
 * 本文件包含TypeScript的高级用法示例，可作为学习参考
 */

// 1. 泛型 (Generics)

// 泛型函数
function identity<T>(arg: T): T {
  return arg;
}

// 泛型接口
interface GenericIdentityFn<T> {
  (arg: T): T;
}

// 泛型类
class GenericNumber<T> {
  zeroValue: T;
  add: (x: T, y: T) => T;
  
  constructor(zeroValue: T, add: (x: T, y: T) => T) {
    this.zeroValue = zeroValue;
    this.add = add;
  }
}

// 泛型约束
interface Lengthwise {
  length: number;
}

function loggingIdentity<T extends Lengthwise>(arg: T): T {
  console.log(arg.length);
  return arg;
}

// 2. 接口 (Interfaces)

// 基本接口
interface User {
  id: number;
  name: string;
  email: string;
  age?: number; // 可选属性
  readonly createdAt: Date; // 只读属性
}

// 函数接口
interface SearchFunc {
  (source: string, subString: string): boolean;
}

// 索引接口
interface StringArray {
  [index: number]: string;
}

// 类实现接口
interface ClockInterface {
  currentTime: Date;
  setTime(d: Date): void;
}

class Clock implements ClockInterface {
  currentTime: Date = new Date();
  setTime(d: Date): void {
    this.currentTime = d;
  }
}

// 3. 高级类型

// 联合类型
function padLeft(value: string, padding: string | number): string {
  if (typeof padding === 'number') {
    return Array(padding + 1).join(' ') + value;
  }
  if (typeof padding === 'string') {
    return padding + value;
  }
  throw new Error(`Expected string or number, got ${typeof padding}.`);
}

// 类型守卫
function isNumber(x: any): x is number {
  return typeof x === "number";
}

function isString(x: any): x is string {
  return typeof x === "string";
}

// 交叉类型
interface Dog {
  bark(): void;
}

interface Pet {
  name: string;
}

type DogPet = Dog & Pet;

// 4. 映射类型
interface ReadonlyUser {
  readonly id: number;
  readonly name: string;
}

// 内置映射类型示例
// Readonly<T> - 将所有属性变为只读
// Partial<T> - 将所有属性变为可选
// Required<T> - 将所有属性变为必需
// Pick<T, K> - 从T中选择属性集K
// Record<K, T> - 创建一个类型，其属性键为K，属性值为T

// 5. 条件类型
// T extends U ? X : Y

type TypeName<T> = 
  T extends string ? "string" :
  T extends number ? "number" :
  T extends boolean ? "boolean" :
  T extends undefined ? "undefined" :
  T extends Function ? "function" :
  "object";

// 6. 类型推断
function inferLiteral<T>(arg: T): T {
  return arg;
}

const literal = inferLiteral("hello"); // literal的类型是 "hello" 字符串字面量类型

// 7. 枚举 (Enums)
enum UserRole {
  Admin,
  User,
  Guest
}

// 8. 命名空间 (Namespaces)
namespace Validation {
  export interface StringValidator {
    isAcceptable(s: string): boolean;
  }
  
  export const lettersRegexp = /^[A-Za-z]+$/;
  export const numberRegexp = /^[0-9]+$/;
  
  export class LettersOnlyValidator implements StringValidator {
    isAcceptable(s: string) {
      return lettersRegexp.test(s);
    }
  }
}

// 导出示例供其他模块使用
export {
  identity,
  GenericIdentityFn,
  GenericNumber,
  loggingIdentity,
  User,
  SearchFunc,
  StringArray,
  ClockInterface,
  Clock,
  padLeft,
  isNumber,
  isString,
  DogPet,
  TypeName,
  inferLiteral,
  UserRole,
  Validation
};