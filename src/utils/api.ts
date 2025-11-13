/**
 * API响应处理工具 - TypeScript高级特性应用示例
 */

import { Context } from 'koa';
import { DeepPartial, TypeGuard, createTypeGuard } from './types';

// 1. API响应类型定义

// 成功响应基础接口
interface SuccessResponse<T = any> {
  success: true;
  data: T;
  message?: string;
  code?: number;
}

// 错误响应基础接口
interface ErrorResponse {
  success: false;
  error: string;
  code: number;
  details?: any;
}

// 统一API响应类型
 type ApiResponse<T = any> = SuccessResponse<T> | ErrorResponse;

// 分页响应类型
interface PaginatedResponse<T> {
  items: T[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// 2. 错误类型枚举
enum HttpErrorType {
  BAD_REQUEST = 'BAD_REQUEST',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  SERVER_ERROR = 'SERVER_ERROR'
}

// 3. HTTP错误码映射
const HttpStatusCodes: Record<HttpErrorType, number> = {
  [HttpErrorType.BAD_REQUEST]: 400,
  [HttpErrorType.UNAUTHORIZED]: 401,
  [HttpErrorType.FORBIDDEN]: 403,
  [HttpErrorType.NOT_FOUND]: 404,
  [HttpErrorType.CONFLICT]: 409,
  [HttpErrorType.VALIDATION_ERROR]: 422,
  [HttpErrorType.SERVER_ERROR]: 500
};

// 4. 错误消息映射
const ErrorMessages: Record<HttpErrorType, string> = {
  [HttpErrorType.BAD_REQUEST]: 'Bad request',
  [HttpErrorType.UNAUTHORIZED]: 'Unauthorized',
  [HttpErrorType.FORBIDDEN]: 'Forbidden',
  [HttpErrorType.NOT_FOUND]: 'Resource not found',
  [HttpErrorType.CONFLICT]: 'Resource conflict',
  [HttpErrorType.VALIDATION_ERROR]: 'Validation error',
  [HttpErrorType.SERVER_ERROR]: 'Internal server error'
};

// 5. 自定义HTTP错误类
class HttpError extends Error {
  public readonly type: HttpErrorType;
  public readonly statusCode: number;
  public readonly details?: any;

  constructor(
    type: HttpErrorType,
    message?: string,
    details?: any
  ) {
    super(message || ErrorMessages[type]);
    this.name = 'HttpError';
    this.type = type;
    this.statusCode = HttpStatusCodes[type];
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

// 6. 类型守卫
function isHttpError(error: any): error is HttpError {
  return error instanceof HttpError;
}

function isSuccessResponse<T>(response: any): response is SuccessResponse<T> {
  return response && typeof response === 'object' && response.success === true;
}

function isErrorResponse(response: any): response is ErrorResponse {
  return response && typeof response === 'object' && response.success === false;
}

// 7. API响应工具类
class ApiResponseHandler {
  // 成功响应
  static success<T>(ctx: Context, data: T, message?: string, code: number = 200): void {
    ctx.status = code;
    ctx.body = {
      success: true,
      data,
      message,
      code
    } as SuccessResponse<T>;
  }

  // 创建错误响应
  static error(ctx: Context, error: Error | HttpError | string, code: number = 500, details?: any): void {
    let statusCode = code;
    let errorMessage = 'Internal server error';
    let errorDetails = details;

    if (isHttpError(error)) {
      statusCode = error.statusCode;
      errorMessage = error.message;
      errorDetails = error.details;
    } else if (error instanceof Error) {
      errorMessage = error.message;
    } else {
      errorMessage = error;
    }

    ctx.status = statusCode;
    ctx.body = {
      success: false,
      error: errorMessage,
      code: statusCode,
      details: errorDetails
    } as ErrorResponse;
  }

  // 分页响应
  static paginate<T>(
    ctx: Context,
    items: T[],
    total: number,
    page: number = 1,
    pageSize: number = 10,
    message?: string
  ): void {
    const totalPages = Math.ceil(total / pageSize);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    const response: PaginatedResponse<T> = {
      items,
      meta: {
        total,
        page,
        pageSize,
        totalPages,
        hasNextPage,
        hasPrevPage
      }
    };

    this.success(ctx, response, message, 200);
  }

  // 验证错误响应
  static validationError(ctx: Context, errors: Record<string, string>): void {
    this.error(
      ctx,
      new HttpError(HttpErrorType.VALIDATION_ERROR, 'Validation failed', errors),
      HttpStatusCodes[HttpErrorType.VALIDATION_ERROR]
    );
  }

  // 资源未找到响应
  static notFound(ctx: Context, resource: string = 'Resource'): void {
    this.error(
      ctx,
      new HttpError(HttpErrorType.NOT_FOUND, `${resource} not found`),
      HttpStatusCodes[HttpErrorType.NOT_FOUND]
    );
  }

  // 未授权响应
  static unauthorized(ctx: Context, message: string = 'Unauthorized'): void {
    this.error(
      ctx,
      new HttpError(HttpErrorType.UNAUTHORIZED, message),
      HttpStatusCodes[HttpErrorType.UNAUTHORIZED]
    );
  }

  // 禁止访问响应
  static forbidden(ctx: Context, message: string = 'Forbidden'): void {
    this.error(
      ctx,
      new HttpError(HttpErrorType.FORBIDDEN, message),
      HttpStatusCodes[HttpErrorType.FORBIDDEN]
    );
  }

  // 冲突响应
  static conflict(ctx: Context, message: string = 'Resource conflict'): void {
    this.error(
      ctx,
      new HttpError(HttpErrorType.CONFLICT, message),
      HttpStatusCodes[HttpErrorType.CONFLICT]
    );
  }

  // 服务器错误响应
  static serverError(ctx: Context, error: Error | string): void {
    console.error('Server error:', error);
    this.error(
      ctx,
      new HttpError(HttpErrorType.SERVER_ERROR, error instanceof Error ? error.message : error),
      HttpStatusCodes[HttpErrorType.SERVER_ERROR]
    );
  }

  // 创建类型安全的数据验证器
  static createValidator<T extends object>(schema: Record<keyof T, (value: any) => boolean>): {
    validate: (data: any) => { isValid: true; data: T } | { isValid: false; errors: Partial<Record<keyof T, string>> };
    middleware: (ctx: Context, next: () => Promise<void>) => Promise<void>;
  } {
    return {
      // 验证函数
      validate(data: any) {
        if (!data || typeof data !== 'object') {
          return { isValid: false, errors: {} as Partial<Record<keyof T, string>> };
        }

        const errors: Partial<Record<keyof T, string>> = {};
        let isValid = true;
        
        for (const [key, validator] of Object.entries(schema) as Array<[keyof T, (value: any) => boolean]>) {
          if (!validator(data[key])) {
            errors[key] = `${String(key)} is invalid`;
            isValid = false;
          }
        }

        if (isValid) {
          return { isValid: true, data: data as T };
        }

        return { isValid: false, errors };
      },

      // Koa中间件
      async middleware(ctx: Context, next: () => Promise<void>) {
        const result = this.validate(ctx.request.body);
        if (!result.isValid) {
          ApiResponseHandler.validationError(ctx, result.errors as Record<string, string>);
          return;
        }
        // 类型断言，告诉TypeScript request.body现在是有效的T类型
        ctx.request.body = result.data;
        await next();
      }
    };
  }
}

// 8. 导出所有类型和工具
export {
  SuccessResponse,
  ErrorResponse,
  ApiResponse,
  PaginatedResponse,
  HttpErrorType,
  HttpError,
  ApiResponseHandler,
  isHttpError,
  isSuccessResponse,
  isErrorResponse
};