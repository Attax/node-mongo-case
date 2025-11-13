/**
 * Koa TypeScript 项目主入口
 * 本文件演示了如何在Koa项目中集成TypeScript高级特性
 */

import Koa from 'koa';
import Router from 'koa-router';
import logger from 'koa-logger';
import json from 'koa-json';
import bodyParser from 'koa-bodyparser';

// 导入TypeScript高级特性示例
import * as tsAdvanced from './typescript-advanced';

// 导入控制器和服务
import { UserController } from './controller/UserController';
import { UserService } from './service/UserService';
import { auth } from './middleware/auth';

// 创建Koa应用实例
const app = new Koa();

// 创建路由器实例
const router = new Router();

// 创建服务和控制器实例
const userService = new UserService();
const userController = new UserController(userService);

// 应用中间件
app.use(logger());
app.use(json());
app.use(bodyParser());

// 响应时间中间件
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  ctx.set('X-Response-Time', `${ms}ms`);
});

// 路由配置

// 健康检查路由 - 公开访问
router.get('/health', async (ctx) => {
  ctx.body = {
    status: 'ok',
    message: 'Server is running',
    timestamp: new Date().toISOString()
  };
});

// TypeScript演示路由 - 展示高级特性的使用
router.get('/ts-demo', async (ctx) => {
  // 演示泛型使用
  const stringIdentity = tsAdvanced.identity<string>('TypeScript is awesome!');
  const numberIdentity = tsAdvanced.identity<number>(42);
  
  // 演示接口使用
  const user: tsAdvanced.User = {
    id: 1,
    name: 'Demo User',
    email: 'demo@example.com',
    createdAt: new Date()
  };
  
  // 演示联合类型和类型守卫
  const paddedString = tsAdvanced.padLeft('TypeScript', 5);
  
  // 演示枚举
  const adminRole = tsAdvanced.UserRole.Admin;
  
  ctx.body = {
    message: 'TypeScript Advanced Features Demo',
    stringIdentity,
    numberIdentity,
    user,
    paddedString,
    adminRole
  };
});

// 用户路由配置

// 公开路由
router.post('/api/users/register', userController.createUser.bind(userController));
router.get('/api/users', userController.getAllUsers.bind(userController));

// 需要认证的路由
router.get('/api/users/:id', auth.required(), userController.getUser.bind(userController));
router.put('/api/users/:id', auth.required(), userController.updateUser.bind(userController));
router.delete('/api/users/:id', auth.admin(), userController.deleteUser.bind(userController));

// 认证路由示例
router.post('/api/login', async (ctx) => {
  // 实际项目中应该实现真实的登录逻辑
  ctx.body = {
    message: 'Login endpoint',
    token: 'mock-jwt-token-for-demo',
    user: {
      id: 1,
      name: 'Demo User',
      role: 'user'
    }
  };
});

// 应用路由
app.use(router.routes());
app.use(router.allowedMethods());

// 默认响应
app.use(async ctx => {
  ctx.status = 404;
  ctx.body = {
    error: 'Not Found',
    message: 'The requested resource was not found'
  };
});

// 启动服务器
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
  console.log('Available endpoints:');
  console.log('  GET  /health          - Health check');
  console.log('  GET  /ts-demo         - TypeScript features demo');
  console.log('  POST /api/users/register - Register new user');
  console.log('  GET  /api/users       - Get all users');
  console.log('  GET  /api/users/:id   - Get user by ID (requires auth)');
  console.log('  PUT  /api/users/:id   - Update user (requires auth)');
  console.log('  DELETE /api/users/:id - Delete user (requires admin)');
});

// 导出应用实例以便测试
export { app };