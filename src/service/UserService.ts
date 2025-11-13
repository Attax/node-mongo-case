/**
 * 用户服务 - TypeScript高级用法示例
 */

import { BaseUser, UserWithProfile, PaginatedResponse, UserRole } from '../model/User';

// 定义API响应类型
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// 定义查询参数类型
interface QueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: UserRole;
}

// 定义创建用户DTO (Data Transfer Object)
interface CreateUserDTO extends Omit<BaseUser, 'id' | 'createdAt'> {
  password: string;
  role?: UserRole;
}

// 定义更新用户DTO
interface UpdateUserDTO extends Partial<Omit<BaseUser, 'id' | 'createdAt'>> {
  password?: string;
}

// 泛型CRUD服务接口
interface CrudService<T, C, U> {
  create(data: C): Promise<ApiResponse<T>>;
  getById(id: number): Promise<ApiResponse<T>>;
  getAll(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<T>>>;
  update(id: number, data: U): Promise<ApiResponse<T>>;
  delete(id: number): Promise<ApiResponse<boolean>>;
}

// 用户服务实现
class UserService implements CrudService<UserWithProfile, CreateUserDTO, UpdateUserDTO> {
  // 模拟数据库操作
  private users: UserWithProfile[] = [];
  private lastId = 0;
  
  // 实现创建用户方法
  async create(data: CreateUserDTO): Promise<ApiResponse<UserWithProfile>> {
    try {
      // 密码加密逻辑 (模拟)
      const hashedPassword = this.hashPassword(data.password);
      
      const newUser: UserWithProfile = {
        id: ++this.lastId,
        name: data.name,
        email: data.email,
        createdAt: new Date(),
        // 实际项目中不会将密码存储在用户对象中，这里只是示例
      };
      
      this.users.push(newUser);
      return { success: true, data: newUser };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to create user'
      };
    }
  }
  
  // 实现获取单个用户方法
  async getById(id: number): Promise<ApiResponse<UserWithProfile>> {
    const user = this.users.find(u => u.id === id);
    if (user) {
      return { success: true, data: user };
    }
    return { success: false, error: 'User not found' };
  }
  
  // 实现获取所有用户方法，带分页和搜索
  async getAll(params: QueryParams = {}): Promise<ApiResponse<PaginatedResponse<UserWithProfile>>> {
    try {
      const { page = 1, pageSize = 10, search, role } = params;
      
      // 过滤用户
      let filteredUsers = [...this.users];
      
      if (search) {
        const searchLower = search.toLowerCase();
        filteredUsers = filteredUsers.filter(
          user => user.name.toLowerCase().includes(searchLower) || 
                 user.email.toLowerCase().includes(searchLower)
        );
      }
      
      // 计算分页
      const startIndex = (page - 1) * pageSize;
      const endIndex = startIndex + pageSize;
      const paginatedUsers = filteredUsers.slice(startIndex, endIndex);
      
      return {
        success: true,
        data: {
          data: paginatedUsers,
          total: filteredUsers.length,
          page,
          pageSize
        }
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get users'
      };
    }
  }
  
  // 实现更新用户方法
  async update(id: number, data: UpdateUserDTO): Promise<ApiResponse<UserWithProfile>> {
    try {
      const userIndex = this.users.findIndex(u => u.id === id);
      
      if (userIndex === -1) {
        return { success: false, error: 'User not found' };
      }
      
      // 处理密码更新
      const updateData = { ...data };
      if (updateData.password) {
        updateData.password = this.hashPassword(updateData.password);
      }
      
      // 更新用户数据
      this.users[userIndex] = { ...this.users[userIndex], ...updateData };
      
      return { success: true, data: this.users[userIndex] };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to update user'
      };
    }
  }
  
  // 实现删除用户方法
  async delete(id: number): Promise<ApiResponse<boolean>> {
    try {
      const userIndex = this.users.findIndex(u => u.id === id);
      
      if (userIndex === -1) {
        return { success: false, error: 'User not found' };
      }
      
      this.users.splice(userIndex, 1);
      return { success: true, data: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to delete user'
      };
    }
  }
  
  // 私有辅助方法
  private hashPassword(password: string): string {
    // 实际项目中应该使用bcrypt等安全的哈希算法
    return `hashed_${password}`;
  }
  
  // 泛型工具方法示例
  async batchOperation<T>(ids: number[], operation: (id: number) => Promise<ApiResponse<T>>): Promise<ApiResponse<T[]>> {
    try {
      const results = await Promise.all(
        ids.map(id => operation(id))
      );
      
      const successfulResults = results
        .filter(result => result.success && result.data !== undefined)
        .map(result => result.data!);
      
      return {
        success: true,
        data: successfulResults
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Batch operation failed'
      };
    }
  }
}

// 导出服务和相关类型
export {
  UserService,
  ApiResponse,
  QueryParams,
  CreateUserDTO,
  UpdateUserDTO,
  CrudService
};