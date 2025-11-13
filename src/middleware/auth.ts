/**
 * 认证中间件 - TypeScript高级用法示例
 */

import { Context, Next } from 'koa';
import { UserRole } from '../model/User';

// 定义JWT payload类型
interface JWTPayload {
  id: number;
  email: string;
  role: UserRole;
  exp: number;
  iat: number;
}

// 定义认证上下文扩展
interface AuthContext extends Context {
  user?: {
    id: number;
    email: string;
    role: UserRole;
  };
}

// 定义权限级别
enum PermissionLevel {
  PUBLIC = 0,
  USER = 1,
  ADMIN = 2
}

// 权限映射
const roleToPermission: Record<UserRole, PermissionLevel> = {
  [UserRole.GUEST]: PermissionLevel.PUBLIC,
  [UserRole.USER]: PermissionLevel.USER,
  [UserRole.ADMIN]: PermissionLevel.ADMIN
};

// 错误响应类型
interface AuthError {
  message: string;
  status: number;
}

// 中间件配置接口
interface AuthMiddlewareOptions {
  requiredRole?: UserRole;
  requireAuth?: boolean;
  excludePaths?: string[];
}

// 类型守卫函数
function isValidJWTPayload(data: any): data is JWTPayload {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof data.id === 'number' &&
    typeof data.email === 'string' &&
    typeof data.role === 'string' &&
    typeof data.exp === 'number' &&
    typeof data.iat === 'number'
  );
}

// 解析JWT令牌的函数 (模拟实现)
function parseJWT(token: string): JWTPayload | null {
  try {
    // 实际项目中应该使用jsonwebtoken库进行验证和解码
    // 这里只是一个模拟实现，用于演示类型
    const decoded = {
      id: 1,
      email: 'user@example.com',
      role: UserRole.USER,
      exp: Math.floor(Date.now() / 1000) + 3600, // 1小时后过期
      iat: Math.floor(Date.now() / 1000)
    };
    
    return decoded;
  } catch (error) {
    return null;
  }
}

// 检查令牌是否过期
function isTokenExpired(payload: JWTPayload): boolean {
  const now = Math.floor(Date.now() / 1000);
  return payload.exp < now;
}

// 检查权限
function hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
  const userPermission = roleToPermission[userRole];
  const requiredPermission = roleToPermission[requiredRole];
  
  return userPermission >= requiredPermission;
}

// 认证中间件工厂函数
function createAuthMiddleware(options: AuthMiddlewareOptions = {}): (ctx: AuthContext, next: Next) => Promise<void> {
  const {
    requiredRole = UserRole.USER,
    requireAuth = true,
    excludePaths = ['/login', '/register']
  } = options;
  
  // 返回中间件函数
  return async (ctx: AuthContext, next: Next): Promise<void> => {
    // 检查是否需要排除此路径
    const isExcluded = excludePaths.some(path => ctx.path.startsWith(path));
    if (isExcluded && !requireAuth) {
      return next();
    }
    
    try {
      // 从请求头获取令牌
      const authHeader = ctx.headers.authorization;
      
      if (!authHeader) {
        if (requireAuth) {
          throw { message: 'Authorization header is required', status: 401 } as AuthError;
        }
        return next();
      }
      
      // 提取令牌
      const [bearer, token] = authHeader.split(' ');
      
      if (bearer !== 'Bearer' || !token) {
        throw { message: 'Invalid authorization format', status: 401 } as AuthError;
      }
      
      // 解析令牌
      const payload = parseJWT(token);
      
      if (!payload || !isValidJWTPayload(payload)) {
        throw { message: 'Invalid token', status: 401 } as AuthError;
      }
      
      // 检查令牌是否过期
      if (isTokenExpired(payload)) {
        throw { message: 'Token has expired', status: 401 } as AuthError;
      }
      
      // 检查权限
      if (requireAuth && !hasPermission(payload.role, requiredRole)) {
        throw { message: 'Insufficient permissions', status: 403 } as AuthError;
      }
      
      // 将用户信息附加到上下文中
      ctx.user = {
        id: payload.id,
        email: payload.email,
        role: payload.role
      };
      
      // 继续处理请求
      await next();
    } catch (error) {
      // 处理认证错误
      const authError = error as AuthError;
      ctx.status = authError.status || 401;
      ctx.body = {
        error: authError.message || 'Authentication failed',
        code: authError.status || 401
      };
    }
  };
}

// 特定角色的中间件快捷函数
export const auth = {
  // 需要认证的中间件
  required: (requiredRole?: UserRole) => createAuthMiddleware({ 
    requiredRole, 
    requireAuth: true 
  }),
  
  // 可选认证的中间件
  optional: () => createAuthMiddleware({ requireAuth: false }),
  
  // 仅管理员的中间件
  admin: () => createAuthMiddleware({ 
    requiredRole: UserRole.ADMIN,
    requireAuth: true 
  }),
  
  // 仅用户的中间件
  user: () => createAuthMiddleware({ 
    requiredRole: UserRole.USER,
    requireAuth: true 
  })
};

// 导出类型
export {
  JWTPayload,
  AuthContext,
  PermissionLevel,
  AuthError,
  AuthMiddlewareOptions
};