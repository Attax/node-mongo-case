/**
 * 用户模型 - TypeScript高级用法示例
 */

// 使用接口定义用户类型
interface BaseUser {
  id: number;
  name: string;
  email: string;
  createdAt: Date;
}

// 使用交叉类型扩展基本用户类型
interface UserWithProfile extends BaseUser {
  age?: number;
  address?: string;
  phone?: string;
}

// 使用泛型定义用户列表响应
interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

type UserResponse = PaginatedResponse<UserWithProfile>;

// 使用枚举定义用户角色
enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
  GUEST = 'guest'
}

// 使用接口和类型守卫实现用户验证
interface UserValidator {
  isValid(user: any): boolean;
}

class DefaultUserValidator implements UserValidator {
  isValid(user: any): user is BaseUser {
    return (
      typeof user.id === 'number' &&
      typeof user.name === 'string' &&
      typeof user.email === 'string' &&
      user.createdAt instanceof Date
    );
  }
}

// 用户类 - 使用泛型和接口
class User<T extends BaseUser = BaseUser> {
  private userData: T;
  private validator: UserValidator;
  
  constructor(userData: T, validator: UserValidator = new DefaultUserValidator()) {
    if (!validator.isValid(userData)) {
      throw new Error('Invalid user data');
    }
    this.userData = userData;
    this.validator = validator;
  }
  
  // 泛型方法示例
  getData<K extends keyof T>(key: K): T[K] {
    return this.userData[key];
  }
  
  // 条件类型示例
  updateData<K extends keyof T>(key: K, value: T[K]): this {
    const updatedUser = { ...this.userData, [key]: value };
    if (this.validator.isValid(updatedUser)) {
      this.userData = updatedUser;
    }
    return this;
  }
  
  // 获取完整用户数据
  toJSON(): T {
    return { ...this.userData };
  }
}

// 类型工具函数
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
type ReadonlyUser<T extends BaseUser = BaseUser> = Readonly<T>;

// 导出所有类型和类
export {
  BaseUser,
  UserWithProfile,
  PaginatedResponse,
  UserResponse,
  UserRole,
  UserValidator,
  DefaultUserValidator,
  User,
  Optional,
  ReadonlyUser
};