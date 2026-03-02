# 外网发布指南（推荐：Render + Vercel）

本项目可以前后端分开部署：

- 后端（Express）：部署到 Render Web Service
- 前端（Vue + Vite）：部署到 Vercel

> 说明：我无法直接登录你的平台账号替你点发布，但项目已经调整为可部署形态，你按以下步骤操作即可。

## 1) 代码推送到 GitHub

在本地执行：

```bash
git init
git add .
git commit -m "init fullstack app"
git branch -M main
git remote add origin <你的仓库地址>
git push -u origin main
```

## 2) 部署后端到 Render

1. 打开 Render，创建 **Web Service**，选择你的 GitHub 仓库。
2. 配置：
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
3. 环境变量：
   - `PORT=10000`（Render 会覆盖为平台端口，填这个也可以）
   - `FRONTEND_ORIGIN=https://你的前端域名.vercel.app`
4. 部署成功后，记下后端地址，例如：
   - `https://dz-q-backend.onrender.com`
5. 验证：
   - 打开 `https://你的后端域名/api/health`，应返回 JSON。

## 3) 部署前端到 Vercel

1. 打开 Vercel，导入同一个 GitHub 仓库。
2. 配置：
   - Framework Preset: `Vite`
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. 如果你后续在前端调用后端 API，请在 Vercel 环境变量中设置：
   - `VITE_API_PROXY_TARGET=https://你的后端域名.onrender.com`
4. 发布后得到前端域名，例如：
   - `https://dz-q-frontend.vercel.app`

## 4) 回填后端 CORS

将 Render 的 `FRONTEND_ORIGIN` 设置成你的真实前端域名。若有多个前端域名可用英文逗号分隔：

```text
FRONTEND_ORIGIN=https://dz-q-frontend.vercel.app,https://www.your-domain.com
```

## 5) 自定义域名（可选）

- Vercel 绑定前端域名
- Render 绑定 API 子域名（如 `api.your-domain.com`）

## 6) 常见问题

- CORS 报错：检查 `FRONTEND_ORIGIN` 是否与前端真实域名完全一致（协议、域名都要一致）。
- 首次 Render 启动慢：免费实例冷启动属正常。
- 部署失败：确认 Root Directory 是否分别为 `backend` 与 `frontend`。
