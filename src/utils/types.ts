/**
 * TypeScript高级类型工具集
 * 本文件包含各种实用的TypeScript高级类型定义和工具函数
 */

// 1. 类型工具函数

// 提取Promise的返回类型
type PromiseType<T> = T extends Promise<infer U> ? U : T;

// 数组元素类型
type ArrayItemType<T> = T extends Array<infer U> ? U : T;

// 函数返回类型
type ReturnType<T> = T extends (...args: any[]) => infer R ? R : any;

// 函数参数类型
type ArgumentTypes<T> = T extends (...args: infer A) => any ? A : never;

// 2. 条件类型扩展

// 可空类型
type Nullable<T> = T | null | undefined;

// 非空类型
type NonNullable<T> = T extends null | undefined ? never : T;

// 检查T是否是U的子类型
type IsSubtype<T, U> = T extends U ? true : false;

// 3. 映射类型增强

// 深度只读类型
type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P];
};

// 深度可选类型
type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// 移除指定属性
type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;

// 选择性地使某些属性可选
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// 选择性地使某些属性必需
type RequiredBy<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

// 4. 联合类型工具

// 从联合类型中排除某些类型
type Exclude<T, U> = T extends U ? never : T;

// 从联合类型中提取某些类型
type Extract<T, U> = T extends U ? T : never;

// 联合类型转交叉类型
type UnionToIntersection<U> = 
  (U extends any ? (k: U) => void : never) extends 
  (k: infer I) => void ? I : never;

// 5. 字符串操作类型

// 字符串字面量类型转大写
type Uppercase<S extends string> = intrinsic;

// 字符串字面量类型转小写
type Lowercase<S extends string> = intrinsic;

// 字符串字面量类型转首字母大写
type Capitalize<S extends string> = intrinsic;

// 字符串字面量类型转首字母小写
type Uncapitalize<S extends string> = intrinsic;

// 6. 索引类型工具

// 获取对象的所有键值对类型
type Entries<T> = {
  [K in keyof T]: [K, T[K]];
}[keyof T][];

// 映射对象的键名（如驼峰转下划线）
type CamelToSnakeCase<S extends string> = 
  S extends `${infer T}${infer U}`
    ? `${T extends Uppercase<T> ? '_' : ''}${Lowercase<T>}${CamelToSnakeCase<U>}`
    : S;

// 7. 运行时类型检查工具

// 类型谓词函数类型
type TypeGuard<T> = (value: any) => value is T;

// 创建类型守卫函数
function createTypeGuard<T extends object>(schema: Partial<Record<keyof T, (value: any) => boolean>>): TypeGuard<T> {
  return (value: any): value is T => {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    
    // 使用更安全的方式进行类型检查
    const schemaEntries = Object.entries(schema) as Array<[keyof T, (value: any) => boolean]>;
    
    for (const [key, validatorFn] of schemaEntries) {
      // 确保验证函数是一个函数
      if (typeof validatorFn !== 'function') {
        continue;
      }
      
      if (!validatorFn(value[key])) {
        return false;
      }
    }
    
    return true;
  };
}

// 8. 装饰器类型定义

// 方法装饰器类型
type MethodDecorator = <T>(
  target: Object,
  propertyKey: string | symbol,
  descriptor: TypedPropertyDescriptor<T>
) => TypedPropertyDescriptor<T> | void;

// 类装饰器类型
type ClassDecorator = <T extends new (...args: any[]) => {}>(
  target: T
) => T | void;

// 属性装饰器类型
type PropertyDecorator = (
  target: Object,
  propertyKey: string | symbol
) => void;

// 参数装饰器类型
type ParameterDecorator = (
  target: Object,
  propertyKey: string | symbol,
  parameterIndex: number
) => void;

// 9. 实用装饰器示例

// 日志装饰器
function LogMethod(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value;
  
  descriptor.value = function(...args: any[]) {
    console.log(`[${new Date().toISOString()}] ${propertyKey} called with:`, args);
    const result = originalMethod.apply(this, args);
    console.log(`[${new Date().toISOString()}] ${propertyKey} returned:`, result);
    return result;
  };
  
  return descriptor;
}

// 错误处理装饰器
function CatchErrors(errorMessage: string = 'An error occurred') {
  return function(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    
    descriptor.value = async function(...args: any[]) {
      try {
        return await originalMethod.apply(this, args);
      } catch (error) {
        console.error(`Error in ${propertyKey}:`, error);
        throw new Error(`${errorMessage}: ${error instanceof Error ? error.message : String(error)}`);
      }
    };
    
    return descriptor;
  };
}

// 10. 不可变数据类型

type Immutable<T> = 
  T extends Function ? T :
  T extends Array<infer U> ? ReadonlyArray<Immutable<U>> :
  T extends object ? Readonly<{ [K in keyof T]: Immutable<T[K]> }> :
  T;

// 11. 泛型工具函数

// 安全获取对象属性，避免undefined错误
function safeGet<T extends object, K1 extends keyof T, K2 extends keyof T[K1]>(
  obj: T,
  key1: K1,
  key2: K2
): T[K1][K2] | undefined;
function safeGet<T extends object, K extends keyof T>(
  obj: T,
  key: K
): T[K] | undefined;
function safeGet<T extends object>(
  obj: T,
  ...keys: string[]
): any | undefined {
  if (!obj || typeof obj !== 'object') {
    return undefined;
  }
  
  let result: any = obj;
  
  for (const key of keys) {
    if (result === null || result === undefined) {
      return undefined;
    }
    result = result[key];
  }
  
  return result;
}

// 12. 异步工具类型

// 异步函数返回类型
type AsyncReturnType<T extends (...args: any[]) => Promise<any>> = 
  PromiseType<ReturnType<T>>;

// 导出所有类型和工具函数
export {
  PromiseType,
  ArrayItemType,
  ReturnType as FunctionReturnType,
  ArgumentTypes,
  Nullable,
  NonNullable,
  IsSubtype,
  DeepReadonly,
  DeepPartial,
  Omit,
  Optional,
  RequiredBy,
  Exclude,
  Extract,
  UnionToIntersection,
  Uppercase,
  Lowercase,
  Capitalize,
  Uncapitalize,
  Entries,
  CamelToSnakeCase,
  TypeGuard,
  createTypeGuard,
  MethodDecorator,
  ClassDecorator,
  PropertyDecorator,
  ParameterDecorator,
  LogMethod,
  CatchErrors,
  Immutable,
  safeGet,
  AsyncReturnType
};