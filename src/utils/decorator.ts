/**
 * 装饰器(Decorators)和混入(Mixins)示例 - TypeScript高级特性应用
 * 本文件展示如何使用装饰器来增强类、方法和属性的功能
 * 以及如何实现混入模式来实现多重继承
 */

// 启用实验性装饰器特性需要在tsconfig.json中配置: "experimentalDecorators": true

// 1. 类装饰器示例

// 类装饰器类型定义
type ClassDecorator = <T extends new (...args: any[]) => any>(
  target: T
) => T | void;

// 日志装饰器 - 为类添加日志功能
function LogClass(logName: string): ClassDecorator {
  return function<T extends new (...args: any[]) => any>(target: T) {
    // 保存原始构造函数
    const original = target;
    
    // 创建新构造函数
    const f: any = function(this: any, ...args: any[]) {
      console.log(`[${logName}] 创建实例`, args);
      // 调用原始构造函数
      return new original(...args);
    };
    
    // 复制原型
    f.prototype = original.prototype;
    
    // 添加静态日志方法
    f.log = (message: string) => {
      console.log(`[${logName}] ${message}`);
    };
    
    return f;
  };
}

// 单例装饰器 - 确保类只有一个实例
function Singleton<T extends new (...args: any[]) => any>(target: T): T {
  // 保存唯一实例
  let instance: any = null;
  
  // 创建新构造函数
  const f: any = function(this: any, ...args: any[]) {
    if (!instance) {
      instance = new target(...args);
    }
    return instance;
  };
  
  // 复制原型
  f.prototype = target.prototype;
  
  return f;
}

// 2. 方法装饰器示例

// 性能装饰器 - 记录方法执行时间
function MeasurePerformance() {
  return function(target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    
    descriptor.value = function(...args: any[]) {
      const start = performance.now();
      const result = originalMethod.apply(this, args);
      const end = performance.now();
      
      console.log(`${String(propertyKey)} 执行时间: ${(end - start).toFixed(2)}ms`);
      return result;
    };
    
    return descriptor;
  };
}

// 缓存装饰器 - 缓存方法返回结果
function Cacheable() {
  return function(target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    // 缓存对象
    const cache = new Map<string, any>();
    
    descriptor.value = function(...args: any[]) {
      // 生成缓存键
      const key = JSON.stringify(args);
      
      if (cache.has(key)) {
        console.log(`${String(propertyKey)} 命中缓存`);
        return cache.get(key);
      }
      
      const result = originalMethod.apply(this, args);
      cache.set(key, result);
      return result;
    };
    
    return descriptor;
  };
}

// 错误处理装饰器 - 捕获并处理方法执行过程中的错误
function ErrorHandler<T>(fallbackValue: T) {
  return function(target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    
    descriptor.value = function(...args: any[]) {
      try {
        return originalMethod.apply(this, args);
      } catch (error) {
        console.error(`方法 ${String(propertyKey)} 执行出错:`, error);
        return fallbackValue;
      }
    };
    
    return descriptor;
  };
}

// 3. 属性装饰器示例

// 属性装饰器类型定义
type PropertyDecorator = (
  target: Object,
  propertyKey: string | symbol
) => void;

// 只读装饰器 - 防止属性被修改
function ReadOnly(): PropertyDecorator {
  return function(target: any, propertyKey: string | symbol) {
    const descriptor: PropertyDescriptor = {
      writable: false,
      configurable: false
    };
    
    Object.defineProperty(target, propertyKey, descriptor);
  };
}

// 观察装饰器 - 监听属性变化
function Observe<T>(callback: (newValue: T, oldValue: T | undefined) => void): PropertyDecorator {
  return function(target: any, propertyKey: string | symbol) {
    // 私有属性名称
    const privateKey = Symbol(`${String(propertyKey)}_private`);
    
    const descriptor: PropertyDescriptor = {
      get: function(this: any) {
        return this[privateKey];
      },
      set: function(this: any, value: T) {
        const oldValue = this[privateKey];
        if (oldValue !== value) {
          this[privateKey] = value;
          callback(value, oldValue);
        }
      },
      enumerable: true,
      configurable: true
    };
    
    Object.defineProperty(target, propertyKey, descriptor);
  };
}

// 4. 参数装饰器示例

// 参数装饰器类型定义
type ParameterDecorator = (
  target: Object,
  propertyKey: string | symbol,
  parameterIndex: number
) => void;

// 必填参数装饰器 - 确保参数不为undefined或null
function Required(): ParameterDecorator {
  return function(target: any, propertyKey: string | symbol, parameterIndex: number) {
    // 获取方法名称
    const methodName = String(propertyKey);
    // 存储被标记为必填的参数索引
    const requiredParamsKey = `__requiredParams_${methodName}`;
    
    // 初始化存储数组
    if (!target[requiredParamsKey]) {
      target[requiredParamsKey] = [];
    }
    
    // 添加当前参数索引
    (target[requiredParamsKey] as number[]).push(parameterIndex);
    
    // 获取原始方法
    const originalMethod = target[methodName];
    
    // 包装方法
    Object.defineProperty(target, methodName, {
      value: function(...args: any[]) {
        // 检查必填参数
        const requiredParams = this[requiredParamsKey] || [];
        for (const index of requiredParams) {
          if (args[index] === undefined || args[index] === null) {
            throw new Error(`参数 ${index} 是必填的`);
          }
        }
        
        // 调用原始方法
        return originalMethod.apply(this, args);
      },
      configurable: true,
      writable: true
    });
  };
}

// 5. 混入(Mixins)模式实现

// 混入类型 - 提取类的实例类型
type ExtractInstanceType<T extends new (...args: any[]) => any> = T extends new (...args: any[]) => infer R ? R : any;

// 混入工厂函数
type Constructor<T = {}> = new (...args: any[]) => T;

// 混入实现 - 为类添加日志功能
type LoggerMixin = {
  log: (message: string) => void;
  error: (message: string) => void;
};

function withLogger<TBase extends Constructor>(Base: TBase): TBase & Constructor<LoggerMixin> {
  return class extends Base {
    log(message: string) {
      console.log(`[${new Date().toISOString()}] INFO: ${message}`);
    }
    
    error(message: string) {
      console.error(`[${new Date().toISOString()}] ERROR: ${message}`);
    }
  };
}

// 混入实现 - 为类添加事件功能
type EventEmitterMixin = {
  on: (event: string, listener: Function) => void;
  off: (event: string, listener: Function) => void;
  emit: (event: string, ...args: any[]) => void;
};

function withEventEmitter<TBase extends Constructor>(Base: TBase): TBase & Constructor<EventEmitterMixin> {
  return class extends Base {
    private _events: Map<string, Function[]> = new Map();
    
    on(event: string, listener: Function) {
      if (!this._events.has(event)) {
        this._events.set(event, []);
      }
      this._events.get(event)!.push(listener);
    }
    
    off(event: string, listener: Function) {
      if (this._events.has(event)) {
        const listeners = this._events.get(event)!;
        const index = listeners.indexOf(listener);
        if (index !== -1) {
          listeners.splice(index, 1);
        }
      }
    }
    
    emit(event: string, ...args: any[]) {
      if (this._events.has(event)) {
        const listeners = this._events.get(event)!;
        for (const listener of listeners) {
          listener(...args);
        }
      }
    }
  };
}

// 6. 组合装饰器
function ComposedDecorators(...decorators: Array<(target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) => PropertyDescriptor | void>) {
  return function(target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    // 按顺序应用装饰器
    decorators.forEach(decorator => {
      descriptor = decorator(target, propertyKey, descriptor) || descriptor;
    });
    return descriptor;
  };
}

// 7. 应用示例 - 注意：在生产环境中使用装饰器需要在tsconfig.json中启用experimentalDecorators选项

// 基础服务类（暂不使用装饰器以避免编译错误）
class BaseService {
  // 示例属性 - 在实际使用时可以添加装饰器
  status: number = 0;
  createdAt: Date = new Date();
  
  performAction(action: string): string {
    console.log(`执行操作: ${action}`);
    return `操作 ${action} 完成`;
  }
}

// 使用混入创建增强的服务类
class EnhancedService extends withEventEmitter(withLogger(BaseService)) {
  fetchData(id: string): string {
    console.log(`获取ID为 ${id} 的数据`);
    // 模拟耗时操作
    for (let i = 0; i < 1000000; i++) {}
    return `数据 ${id}`;
  }
}

// 装饰器使用示例（仅作参考，不实际应用以避免编译错误）
/*
// 使用装饰器的示例类
@LogClass('Service')
class DecoratedService {
  @Observe<number>((newValue, oldValue) => {
    console.log(`状态从 ${oldValue} 变更为 ${newValue}`);
  })
  status: number = 0;
  
  @ReadOnly()
  createdAt: Date = new Date();
  
  @MeasurePerformance()
  @ErrorHandler<string>('操作失败')
  performAction(action: string): string {
    return `操作 ${action} 完成`;
  }
}
*/

// 8. 导出所有装饰器和混入
export {
  LogClass,
  Singleton,
  MeasurePerformance,
  Cacheable,
  ErrorHandler,
  ReadOnly,
  Observe,
  Required,
  withLogger,
  withEventEmitter,
  ComposedDecorators,
  ExtractInstanceType,
  Constructor,
  BaseService,
  EnhancedService
};