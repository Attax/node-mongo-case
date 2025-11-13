/**
 * 数据转换工具 - TypeScript高级类型应用示例
 * 本文件展示如何使用泛型、映射类型和条件类型进行类型安全的数据转换
 */

// 1. 类型定义

// 深递归映射类型 - 将对象的所有属性类型根据转换函数映射到新类型
type DeepTransform<T, U> = 
  T extends Array<infer V> ? Array<DeepTransform<V, U>> :
  T extends object ? {
    [K in keyof T]: DeepTransform<T[K], U>
  } :
  U;

// 可选字段映射 - 将所有可选字段标记为null或undefined
type NullableOptional<T> = {
  [K in keyof T]: T[K] extends Required<T>[K] ? T[K] : T[K] | null | undefined;
};

// 字段选择器类型 - 允许选择对象的特定字段
type PickKeys<T, K extends keyof T> = Pick<T, K>;

// 字段排除类型 - 排除对象的特定字段
type OmitKeys<T, K extends keyof T> = Omit<T, K>;

// 驼峰转下划线类型
type CamelToSnake<T> = T extends string 
  ? T extends `${infer A}${infer B}`
    ? B extends Uncapitalize<B>
      ? `${Lowercase<A>}${CamelToSnake<B>}`
      : `${Lowercase<A>}_${CamelToSnake<Uncapitalize<B>>}`
    : T
  : T;

// 下划线转驼峰类型
type SnakeToCamel<T> = T extends string
  ? T extends `${infer A}_${infer B}`
    ? `${A}${Capitalize<SnakeToCamel<B>>}`
    : T
  : T;

// 对象键名转换器类型
type TransformKeys<T, F extends (key: string) => string> = {
  [K in keyof T as F extends (key: string) => infer R ? R extends string ? R : never : never]: T[K];
};

// 2. 字符串转换工具函数

// 驼峰转下划线
function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

// 下划线转驼峰
function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

// 3. 数据转换器类
class DataTransformer {
  // 深度转换对象中的所有键名（如驼峰转下划线或下划线转驼峰）
  static transformKeys<T extends object>(
    obj: T,
    transformFn: (key: string) => string
  ): Record<string, any> {
    if (Array.isArray(obj)) {
      return obj.map(item => 
        typeof item === 'object' && item !== null 
          ? this.transformKeys(item, transformFn)
          : item
      );
    }

    const result: Record<string, any> = {};
    
    for (const [key, value] of Object.entries(obj)) {
      const transformedKey = transformFn(key);
      
      if (value === null || value === undefined) {
        result[transformedKey] = value;
      } else if (typeof value === 'object') {
        result[transformedKey] = this.transformKeys(value, transformFn);
      } else {
        result[transformedKey] = value;
      }
    }
    
    return result;
  }

  // 驼峰命名转换为下划线命名
  static toSnakeCase<T extends object>(obj: T): Record<string, any> {
    return this.transformKeys(obj, camelToSnake);
  }

  // 下划线命名转换为驼峰命名
  static toCamelCase<T extends object>(obj: T): Record<string, any> {
    return this.transformKeys(obj, snakeToCamel);
  }

  // 选择对象的特定字段
  static pick<T extends object, K extends keyof T>(obj: T, keys: K[]): PickKeys<T, K> {
    const result = {} as PickKeys<T, K>;
    
    keys.forEach(key => {
      if (key in obj) {
        result[key] = obj[key];
      }
    });
    
    return result;
  }

  // 排除对象的特定字段
  static omit<T extends object, K extends keyof T>(obj: T, keys: K[]): OmitKeys<T, K> {
    const result = { ...obj };
    
    keys.forEach(key => {
      delete (result as any)[key];
    });
    
    return result as OmitKeys<T, K>;
  }

  // 深度克隆对象
  static deepClone<T>(obj: T): T {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.deepClone(item)) as unknown as T;
    }

    const cloned = {} as T;
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        cloned[key as keyof T] = this.deepClone(obj[key as keyof T]);
      }
    }
    
    return cloned;
  }

  // 将可选字段设置为null
  static nullifyOptional<T extends object>(obj: T): NullableOptional<T> {
    const result = { ...obj } as NullableOptional<T>;
    
    Object.keys(result).forEach(key => {
      if (result[key as keyof T] === undefined) {
        result[key as keyof T] = null as any;
      }
    });
    
    return result;
  }

  // 合并两个对象，支持深度合并
  static merge<T extends object, U extends object>(target: T, source: U): T & U {
    const result = { ...target } as T & U;
    
    for (const key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        const sourceValue = source[key as keyof U];
        const targetValue = result[key as keyof (T & U)];
        
        if (
          sourceValue !== null && 
          typeof sourceValue === 'object' &&
          targetValue !== null &&
          typeof targetValue === 'object' &&
          !Array.isArray(sourceValue) &&
          !Array.isArray(targetValue)
        ) {
          // 深度合并对象
          result[key as keyof (T & U)] = this.merge(targetValue, sourceValue) as any;
        } else {
          // 直接覆盖
          result[key as keyof (T & U)] = sourceValue as any;
        }
      }
    }
    
    return result;
  }

  // 将对象转换为查询字符串
  static toQueryString<T extends object>(obj: T): string {
    const params = new URLSearchParams();
    
    function addParams(prefix: string, value: any) {
      if (value === null || value === undefined) return;
      
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          addParams(`${prefix}[${index}]`, item);
        });
      } else if (typeof value === 'object') {
        Object.entries(value).forEach(([key, val]) => {
          const newKey = prefix ? `${prefix}[${key}]` : key;
          addParams(newKey, val);
        });
      } else {
        params.append(prefix, String(value));
      }
    }
    
    Object.entries(obj).forEach(([key, value]) => {
      addParams(key, value);
    });
    
    return params.toString();
  }

  // 从查询字符串解析对象
  static fromQueryString<T extends object>(queryString: string): Partial<T> {
    const params = new URLSearchParams(queryString);
    const result: Record<string, any> = {};
    
    params.forEach((value, key) => {
      // 处理嵌套参数
      if (key.includes('[')) {
        const parts = key.split(/\[|\]/).filter(Boolean);
        let current = result;
        
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          
          if (i === parts.length - 1) {
            // 最后一个部分，设置值
            current[part] = value;
          } else {
            // 中间部分，确保对象存在
            if (!current[part]) {
              // 检查下一部分是否是数字索引
              current[part] = /^\d+$/.test(parts[i + 1]) ? [] : {};
            }
            current = current[part];
          }
        }
      } else {
        // 简单参数
        result[key] = value;
      }
    });
    
    return result as Partial<T>;
  }

  // 类型转换辅助函数 - 转换字符串值到适当的类型
  static coerceTypes<T extends object>(obj: Record<string, string>): Partial<T> {
    const result: Record<string, any> = {};
    
    Object.entries(obj).forEach(([key, value]) => {
      // 尝试转换为数字
      if (!isNaN(Number(value)) && value.trim() !== '') {
        result[key] = Number(value);
      }
      // 尝试转换为布尔值
      else if (value.toLowerCase() === 'true' || value.toLowerCase() === 'false') {
        result[key] = value.toLowerCase() === 'true';
      }
      // 尝试转换为null
      else if (value.toLowerCase() === 'null') {
        result[key] = null;
      }
      // 尝试转换为空
      else if (value.toLowerCase() === 'undefined' || value === '') {
        result[key] = undefined;
      }
      // 保持为字符串
      else {
        result[key] = value;
      }
    });
    
    return result as Partial<T>;
  }
}

// 4. 导出所有类型和工具
export {
  DeepTransform,
  NullableOptional,
  PickKeys,
  OmitKeys,
  CamelToSnake,
  SnakeToCamel,
  TransformKeys,
  camelToSnake,
  snakeToCamel,
  DataTransformer
};