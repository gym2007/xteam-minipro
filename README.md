# X-team 微信小程序

基于 [uni-app](https://uniapp.dcloud.net.cn/) 实现的 X-team 精英小队协作小程序，需求见 `docs/FEATURES.md`，接口见 `docs/API.md`。

## 开发

```bash
npm install
npm run dev:mp-weixin
```

### ⚠️ 微信开发者工具导入目录（重要）

**不要**打开项目根目录 `xteam-minipro`（根目录没有 `app.json`，会报错）。

| 模式 | 先执行 | 微信工具「导入项目」选择的目录 |
|------|--------|--------------------------------|
| 开发 | `npm run dev:mp-weixin` | `xteam-minipro/dist/dev/mp-weixin` |
| 生产 | `npm run build:mp-weixin` | `xteam-minipro/dist/build/mp-weixin` |

确认该目录下存在 `app.json`、`app.js`、`project.config.json` 后再预览。

## 生产构建

```bash
npm run build:mp-weixin
```

产物目录：`dist/build/mp-weixin`（同上表）。

## H5 生产部署（Nginx 同源反代）

构建：

```bash
npm run build:h5
```

静态资源目录：`dist/build/h5`。生产环境默认请求 **相对路径** `/v1`（见 `.env.production`），与页面同域，由 Nginx 转发到后端，避免打包进 `localhost`。

示例 Nginx（按实际后端地址修改 `proxy_pass`）：

```nginx
server {
    listen 443 ssl;
    server_name your.domain.com;

    root /var/www/xteam-h5;   # dist/build/h5 内容
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /v1/ {
        proxy_pass http://127.0.0.1:8081/v1/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /v1/ws {
        proxy_pass http://127.0.0.1:8081/v1/ws;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

修改 `.env.production` 后需重新执行 `npm run build:h5`。若 API 无 `/v1` 前缀，将 `VITE_API_BASE_URL` 改为 `/` 并同步调整 `location`。

## 配置

- 开发后端：`http://localhost:8081`，REST 前缀 `/v1`（见 `.env.development`）
- 生产 H5：同源 `/v1`（见 `.env.production`）
- 登录等示例：`POST http://localhost:8081/v1/auth/login`
- 演示账号：`demo@xteam.io` / `12345678`

### 常见报错

- **`Cannot read property '$vm' of undefined`**：请使用原生 TabBar（勿开 `custom: true`），清缓存后重新编译。
- **`webapi_getwxaasyncsecinfo:fail`**：游客模式/未配置 AppID 时常见，在 `src/manifest.json` 填写 AppID，或使用测试号；一般不影响本地联调。

### 微信小程序联调 localhost

1. `src/manifest.json` 已设 `urlCheck: false`（开发用）
2. 微信开发者工具 → **详情 → 本地设置** → 勾选 **不校验合法域名、web-view、TLS…**
3. 修改 `.env.development` 后需重新执行 `npm run dev:mp-weixin` 或 `npm run build:mp-weixin`

若后端**没有** `/v1` 前缀，把 `.env.development` 里的 `VITE_API_BASE_URL` 改为 `http://localhost:8081`。

## 构建

```bash
npm run build:mp-weixin
```

产物在 `dist/build/mp-weixin`。
