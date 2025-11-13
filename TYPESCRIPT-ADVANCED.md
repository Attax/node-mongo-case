# TypeScript 高级特性使用指南

本文档详细介绍了在 Koa + TypeScript 项目中实现和使用的 TypeScript 高级特性，帮助开发者更好地理解和应用这些特性。

## 目录

- [1. 泛型 (Generics)](#1-泛型-generics)
- [2. 接口 (Interfaces)](#2-接口-interfaces)
- [3. 高级类型](#3-高级类型)
  - [3.1 联合类型和交叉类型](#31-联合类型和交叉类型)
  - [3.2 映射类型](#32-映射类型)
  - [3.3 条件类型](#33-条件类型)
  - [3.4 类型守卫](#34-类型守卫)
- [4. 装饰器 (Decorators)](#4-装饰器-decorators)
- [5. 混入 (Mixins)](#5-混入-mixins)
- [6. 命名空间和模块](#6-命名空间和模块)
- [7. 实用工具类型](#7-实用工具类型)
- [8. 异步编程与类型](#8-异步编程与类型)
- [9. 最佳实践](#9-最佳实践)

## 1. 泛型 (Generics)

泛型允许我们编写可重用的组件，这些组件可以与多种类型一起工作，而不是单一类型。

### 基本用法

```typescript
// 泛型函数
function identity<T>(arg: T): T {
  return arg;
}

// 泛型类
class GenericClass<T> {
  value: T;
  constructor(value: T) {
    this.value = value;
  }
}

// 泛型接口
interface GenericInterface<T> {
  (arg: T): T;
}
```

### 在项目中的应用

在 `src/service/UserService.ts` 中，我们使用泛型创建了一个通用的 CRUD 服务接口：

```typescript
// 通用 CRUD 服务接口
export interface ICRUDService<T, K> {
  create(item: K): Promise<T>;
  getById(id: string): Promise<T | null>;
  update(id: string, item: Partial<K>): Promise<T | null>;
  delete(id: string): Promise<boolean>;
  getAll(): Promise<T[]>;
}
```

## 2. 接口 (Interfaces)

接口定义了对象的形状，描述了对象应该有哪些属性和方法。

### 基本用法

```typescript
interface User {
  id: string;
  name: string;
  email: string;
  age?: number; // 可选属性
  readonly createdAt: Date; // 只读属性
}
```

### 函数接口

```typescript
interface SearchFunc {
  (source: string, subString: string): boolean;
}
```

### 索引接口

```typescript
interface StringArray {
  [index: number]: string;
}
```

### 类实现接口

```typescript
interface ClockInterface {
  currentTime: Date;
  setTime(d: Date): void;
}

class Clock implements ClockInterface {
  currentTime: Date = new Date();
  setTime(d: Date) {
    this.currentTime = d;
  }
}
```

### 在项目中的应用

在 `src/model/User.ts` 中，我们定义了多个接口来规范用户数据结构：

```typescript
// 基础用户接口
export interface BaseUser {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
}

// 用户资料接口
export interface UserProfile {
  firstName?: string;
  lastName?: string;
  age?: number;
  avatar?: string;
}

// 完整用户接口（交叉类型）
export type UserWithProfile = BaseUser & UserProfile;
```

## 3. 高级类型

### 3.1 联合类型和交叉类型

**联合类型**表示一个值可以是几种类型之一，使用 `|` 分隔每个类型。

```typescript
type StringOrNumber = string | number;
```

**交叉类型**将多个类型合并为一个，使用 `&` 分隔每个类型。

```typescript
type Combined = { a: number } & { b: string };
```

### 3.2 映射类型

映射类型允许我们基于旧类型创建新类型。

```typescript
// 将对象的所有属性变为只读
interface Readonly<T> {
  readonly [P in keyof T]: T[P];
}

// 将对象的所有属性变为可选
interface Partial<T> {
  [P in keyof T]?: T[P];
}
```

### 3.3 条件类型

条件类型根据类型关系选择不同的类型。

```typescript
type TypeName<T> = 
  T extends string ? "string" :
  T extends number ? "number" :
  T extends boolean ? "boolean" :
  T extends undefined ? "undefined" :
  T extends Function ? "function" :
  "object";
```

### 3.4 类型守卫

类型守卫是运行时检查，确保某个值属于特定类型。

```typescript
// 使用 typeof 类型守卫
function isNumber(x: any): x is number {
  return typeof x === "number";
}

// 使用 instanceof 类型守卫
function isDate(x: any): x is Date {
  return x instanceof Date;
}

// 使用自定义类型守卫
function isUser(x: any): x is User {
  return x && typeof x.id === "string" && typeof x.name === "string";
}
```

### 在项目中的应用

在 `src/utils/transformer.ts` 中，我们使用了多个高级类型来实现数据转换功能：

```typescript
// 深递归映射类型
type DeepTransform<T, U> = 
  T extends Array<infer V> ? Array<DeepTransform<V, U>> :
  T extends object ? {
    [K in keyof T]: DeepTransform<T[K], U>
  } :
  U;

// 可选字段映射
type NullableOptional<T> = {
  [K in keyof T]: T[K] extends Required<T>[K] ? T[K] : T[K] | null | undefined;
};
```

## 4. 装饰器 (Decorators)

装饰器是一种特殊类型的声明，可以附加到类声明、方法、访问器、属性或参数上。装饰器使用 `@expression` 形式，其中 expression 必须求值为一个函数，该函数将在运行时被调用。

### 类装饰器

```typescript
function sealed(constructor: Function) {
  Object.seal(constructor);
  Object.seal(constructor.prototype);
}

@sealed
class Greeter {
  greeting: string;
  constructor(message: string) {
    this.greeting = message;
  }
  greet() {
    return "Hello, " + this.greeting;
  }
}
```

### 方法装饰器

```typescript
function enumerable(value: boolean) {
  return function(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    descriptor.enumerable = value;
  };
}

class Greeter {
  greeting: string;
  constructor(message: string) {
    this.greeting = message;
  }

  @enumerable(false)
  greet() {
    return "Hello, " + this.greeting;
  }
}
```

### 在项目中的应用

在 `src/utils/decorator.ts` 中，我们实现了多个装饰器来增强类和方法：

```typescript
// 性能装饰器
@MeasurePerformance()
performAction(action: string): string {
  console.log(`执行操作: ${action}`);
  return `操作 ${action} 完成`;
}

// 组合装饰器
@ComposedDecorators(
  MeasurePerformance(),
  Cacheable()
)
fetchData(id: string): string {
  console.log(`获取ID为 ${id} 的数据`);
  return `数据 ${id}`;
}
```

## 5. 混入 (Mixins)

混入是一种模式，允许我们将多个类的功能组合到一个类中，实现类似多重继承的效果。

### 基本实现

```typescript
// 定义一个混入函数
function applyMixins(derivedCtor: any, baseCtors: any[]) {
  baseCtors.forEach(baseCtor => {
    Object.getOwnPropertyNames(baseCtor.prototype).forEach(name => {
      Object.defineProperty(derivedCtor.prototype, name, 
        Object.getOwnPropertyDescriptor(baseCtor.prototype, name)!);
    });
  });
}
```

### 在项目中的应用

在 `src/utils/decorator.ts` 中，我们实现了混入工厂函数：

```typescript
// 使用混入创建增强的服务类
class EnhancedService extends withEventEmitter(withLogger(BaseService)) {
  // ...
}

// 混入工厂函数
type Constructor<T = {}> = new (...args: any[]) => T;

function withLogger<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    log(message: string) {
      console.log(`[INFO] ${message}`);
    }
  };
}
```

## 6. 命名空间和模块

TypeScript 提供了两种组织代码的方式：命名空间和模块。现代 TypeScript 开发推荐使用模块（ES 模块）。

### 模块导入导出

```typescript
// 导出
export interface User {
  id: string;
  name: string;
}

export function createUser(id: string, name: string): User {
  return { id, name };
}

// 导入
import { User, createUser } from './user';
```

### 命名空间

```typescript
namespace Validation {
  export interface StringValidator {
    isAcceptable(s: string): boolean;
  }
  
  export class ZipCodeValidator implements StringValidator {
    isAcceptable(s: string) {
      return s.length === 5 && /^\d+$/.test(s);
    }
  }
}
```

## 7. 实用工具类型

TypeScript 内置了多种实用工具类型，可以简化常见的类型转换。

### 常见实用工具类型

- `Partial<T>`: 将 T 类型的所有属性变为可选
- `Required<T>`: 将 T 类型的所有属性变为必填
- `Readonly<T>`: 将 T 类型的所有属性变为只读
- `Record<K, T>`: 创建一个类型，其属性键为 K，属性值为 T
- `Pick<T, K>`: 从 T 类型中选择属性集 K
- `Omit<T, K>`: 从 T 类型中排除属性集 K
- `Exclude<T, U>`: 从 T 中排除可以赋值给 U 的类型
- `Extract<T, U>`: 从 T 中提取可以赋值给 U 的类型
- `ReturnType<T>`: 获取函数类型 T 的返回类型
- `Parameters<T>`: 获取函数类型 T 的参数类型元组

### 在项目中的应用

在 `src/utils/types.ts` 中，我们扩展了内置的实用工具类型，创建了更多高级类型：

```typescript
// Promise 类型提取
export type PromiseType<T> = T extends Promise<infer U> ? U : T;

// 数组元素类型
export type ArrayElement<T> = T extends Array<infer U> ? U : T;

// 条件类型扩展
export type NonNullable<T> = T extends null | undefined ? never : T;
```

## 8. 异步编程与类型

TypeScript 提供了强大的类型支持，使异步编程更加安全和可预测。

### Promise 类型

```typescript
function fetchData(): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => resolve("数据已获取"), 1000);
  });
}

async function processData() {
  const data = await fetchData(); // 自动推断为 string 类型
  console.log(data);
}
```

### 在项目中的应用

在 `src/service/UserService.ts` 中，我们使用 Promise 和异步/等待模式实现了服务层：

```typescript
async create(userData: CreateUserDTO): Promise<User> {
  // 类型安全的异步操作
  const user: User = {
    id: generateId(),
    username: userData.username,
    email: userData.email,
    createdAt: new Date(),
    ...userData.profile
  };
  
  // 模拟异步操作
  return new Promise((resolve) => {
    setTimeout(() => {
      this.users.push(user);
      resolve(user);
    }, 100);
  });
}
```

## 9. 最佳实践

### 类型声明

- **避免使用 `any` 类型**：尽可能使用具体类型，只在必要时使用 `any`
- **使用类型别名**：为复杂类型创建类型别名，提高代码可读性
- **使用联合类型**：当值可能属于多种类型时使用联合类型

### 接口 vs. 类型别名

- 使用接口定义对象的形状
- 使用类型别名定义联合类型、交叉类型等

### 泛型的使用

- 在创建可重用组件时使用泛型
- 为泛型添加约束，确保类型安全

### 类型守卫

- 使用类型守卫使代码更加类型安全
- 在条件分支中使用类型守卫缩小类型范围

### 装饰器的使用

- 使用装饰器分离关注点（如日志记录、性能监测）
- 组合多个装饰器以实现复杂功能

## 总结

TypeScript 的高级特性为我们提供了强大的类型系统，帮助我们编写更加安全、可维护的代码。通过本文档介绍的泛型、接口、高级类型、装饰器和混入等特性，我们可以构建更加健壮的应用程序。

在实际开发中，应该根据项目需求和团队熟悉度，合理选择和应用这些特性，避免过度设计。

---

*本文档由 Koa + TypeScript 项目团队提供，最后更新于 2023 年 6 月*