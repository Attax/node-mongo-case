/**
 * 用户控制器 - TypeScript高级用法示例
 */

import { Context } from 'koa';
import { UserService, CreateUserDTO, UpdateUserDTO } from '../service/UserService';

// 定义控制器接口
interface IUserController {
  createUser(ctx: Context): Promise<void>;
  getUser(ctx: Context): Promise<void>;
  getAllUsers(ctx: Context): Promise<void>;
  updateUser(ctx: Context): Promise<void>;
  deleteUser(ctx: Context): Promise<void>;
}

// 自定义Koa上下文类型扩展
interface CustomContext extends Context {
  validate?: <T>(schema: any) => T;
}

// 类型守卫函数
function isValidCreateUserDTO(data: any): data is CreateUserDTO {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof data.name === 'string' &&
    typeof data.email === 'string' &&
    typeof data.password === 'string'
  );
}

function isValidUpdateUserDTO(data: any): data is UpdateUserDTO {
  return (
    typeof data === 'object' &&
    data !== null
  );
}

// 错误响应类型
interface ErrorResponse {
  error: string;
  code: number;
}

// 成功响应类型
interface SuccessResponse<T> {
  data: T;
  message?: string;
}

// 用户控制器实现
class UserController implements IUserController {
  private userService: UserService;
  
  constructor(userService: UserService = new UserService()) {
    this.userService = userService;
  }
  
  // 创建用户
  async createUser(ctx: CustomContext): Promise<void> {
    try {
      // 类型守卫验证请求体
      if (!isValidCreateUserDTO(ctx.request.body)) {
        ctx.status = 400;
        ctx.body = { error: 'Invalid user data', code: 400 } as ErrorResponse;
        return;
      }
      
      const result = await this.userService.create(ctx.request.body);
      
      if (result.success && result.data) {
        ctx.status = 201;
        ctx.body = { 
          data: result.data, 
          message: 'User created successfully' 
        } as SuccessResponse<typeof result.data>;
      } else {
        ctx.status = 400;
        ctx.body = { error: result.error || 'Failed to create user', code: 400 } as ErrorResponse;
      }
    } catch (error) {
      ctx.status = 500;
      ctx.body = { 
        error: error instanceof Error ? error.message : 'Internal server error', 
        code: 500 
      } as ErrorResponse;
    }
  }
  
  // 获取单个用户
  async getUser(ctx: CustomContext): Promise<void> {
    try {
      // 参数类型安全处理
      const userId = parseInt(ctx.params.id, 10);
      
      if (isNaN(userId)) {
        ctx.status = 400;
        ctx.body = { error: 'Invalid user ID', code: 400 } as ErrorResponse;
        return;
      }
      
      const result = await this.userService.getById(userId);
      
      if (result.success && result.data) {
        ctx.status = 200;
        ctx.body = { data: result.data } as SuccessResponse<typeof result.data>;
      } else {
        ctx.status = 404;
        ctx.body = { error: result.error || 'User not found', code: 404 } as ErrorResponse;
      }
    } catch (error) {
      ctx.status = 500;
      ctx.body = { 
        error: error instanceof Error ? error.message : 'Internal server error', 
        code: 500 
      } as ErrorResponse;
    }
  }
  
  // 获取所有用户
  async getAllUsers(ctx: CustomContext): Promise<void> {
    try {
      // 查询参数处理与类型转换
      const queryParams = {
        page: ctx.query.page ? parseInt(ctx.query.page as string, 10) : undefined,
        pageSize: ctx.query.pageSize ? parseInt(ctx.query.pageSize as string, 10) : undefined,
        search: ctx.query.search as string,
        role: ctx.query.role as any
      };
      
      // 过滤掉undefined值
      const filteredParams = Object.fromEntries(
        Object.entries(queryParams).filter(([_, value]) => value !== undefined)
      );
      
      const result = await this.userService.getAll(filteredParams);
      
      if (result.success && result.data) {
        ctx.status = 200;
        ctx.body = { data: result.data } as SuccessResponse<typeof result.data>;
      } else {
        ctx.status = 500;
        ctx.body = { error: result.error || 'Failed to get users', code: 500 } as ErrorResponse;
      }
    } catch (error) {
      ctx.status = 500;
      ctx.body = { 
        error: error instanceof Error ? error.message : 'Internal server error', 
        code: 500 
      } as ErrorResponse;
    }
  }
  
  // 更新用户
  async updateUser(ctx: CustomContext): Promise<void> {
    try {
      // 参数验证
      const userId = parseInt(ctx.params.id, 10);
      
      if (isNaN(userId)) {
        ctx.status = 400;
        ctx.body = { error: 'Invalid user ID', code: 400 } as ErrorResponse;
        return;
      }
      
      if (!isValidUpdateUserDTO(ctx.request.body)) {
        ctx.status = 400;
        ctx.body = { error: 'Invalid update data', code: 400 } as ErrorResponse;
        return;
      }
      
      const result = await this.userService.update(userId, ctx.request.body);
      
      if (result.success && result.data) {
        ctx.status = 200;
        ctx.body = { 
          data: result.data, 
          message: 'User updated successfully' 
        } as SuccessResponse<typeof result.data>;
      } else {
        ctx.status = 404;
        ctx.body = { error: result.error || 'Failed to update user', code: 404 } as ErrorResponse;
      }
    } catch (error) {
      ctx.status = 500;
      ctx.body = { 
        error: error instanceof Error ? error.message : 'Internal server error', 
        code: 500 
      } as ErrorResponse;
    }
  }
  
  // 删除用户
  async deleteUser(ctx: CustomContext): Promise<void> {
    try {
      const userId = parseInt(ctx.params.id, 10);
      
      if (isNaN(userId)) {
        ctx.status = 400;
        ctx.body = { error: 'Invalid user ID', code: 400 } as ErrorResponse;
        return;
      }
      
      const result = await this.userService.delete(userId);
      
      if (result.success) {
        ctx.status = 200;
        ctx.body = { 
          data: { success: true }, 
          message: 'User deleted successfully' 
        } as SuccessResponse<{ success: boolean }>;
      } else {
        ctx.status = 404;
        ctx.body = { error: result.error || 'Failed to delete user', code: 404 } as ErrorResponse;
      }
    } catch (error) {
      ctx.status = 500;
      ctx.body = { 
        error: error instanceof Error ? error.message : 'Internal server error', 
        code: 500 
      } as ErrorResponse;
    }
  }
}

// 导出控制器
export {
  UserController,
  IUserController,
  CustomContext,
  ErrorResponse,
  SuccessResponse
};