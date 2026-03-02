# DZ_Q 全栈项目（从 0 初始化）

## 技术栈

- 前端：Vue 3 + Vite
- 后端：Node.js + Express
- 联调：Vite 代理 `/api` 到后端

## 目录结构

- `frontend`：前端项目
- `backend`：后端项目
- 根目录：统一启动脚本

## 快速开始

1. 安装根目录依赖（用于并行启动）
   - `npm install --cache ./.npm-cache --no-audit --no-fund`
2. 安装后端依赖
   - `npm install --prefix backend --cache ./.npm-cache --no-audit --no-fund`
3. 安装前端依赖
   - `npm install --prefix frontend --cache ./.npm-cache --no-audit --no-fund`
4. 启动前后端
   - `npm run dev`

## VS Code 工作区用法

- 运行任务：`Terminal -> Run Task -> Dev: Fullstack`
- 后端调试：`Run and Debug -> Debug Backend (Node)`
- 推荐扩展会在打开工作区时提示安装

## 环境变量

- `backend/.env`：
  - `PORT=3000`
  - `FRONTEND_ORIGIN=http://localhost:5173`
- `frontend/.env`：
  - `FRONTEND_PORT=5173`
  - `VITE_API_PROXY_TARGET=http://localhost:3000`

## 默认端口

- 前端：`5173`
- 后端：`3000`

## 已提供 API

- `GET /api/health`
- `GET /api/hello`

## 外网发布

- 推荐方案：Render（后端） + Vercel（前端）
- 详细步骤见：[DEPLOY.md](DEPLOY.md)
