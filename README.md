# Node-LocalStartPage

## 项目简介

Node-LocalStartPage 是一个基于 Node.js 的本地浏览器起始页。项目服务端使用 Node.js 原生 `http` 模块，前端使用原生 ES Module，用户数据以 JSON 文件形式保存在本地。项目不依赖第三方运行时包，也不依赖数据库，适合作为本地新标签页或主页使用。

## 功能

- 时钟与日期：支持 24 小时制 / 12 小时制，可显示或隐藏秒和日期。
- 多搜索引擎：内置多个搜索源，支持新增、删除搜索引擎。
- 搜索设置：可设置默认搜索引擎，可选择是否在新标签页打开搜索结果。
- 快捷键录制：新增搜索引擎时可录制快捷键，并校验页面保留键和重复快捷键。
- 书签管理：支持添加和删除书签，点击书签后在新标签页打开。
- 便签：文本输入后自动保存，数据持久化到本地 JSON 文件。
- 自定义背景：支持从本地背景图库选择图片、上传图片到图库，或使用网络图片 URL。
- 背景调节：可调整背景模糊和亮度。
- 页面设置：可修改服务器 host/port、时钟格式、默认搜索引擎、搜索打开方式。
- 系统信息：显示进程 PID、Node 版本、内存、CPU 使用率和网络状态，并定时刷新。
- JSON 文件存储：业务数据保存在 `server/data` 目录中，便于查看和备份。

## 运行需求

- Node.js 22 或更高版本。
- 项目没有第三方依赖，无需安装额外包。
- 不需要数据库服务。
- 默认监听地址为 `localhost:3000`。

## 快速开始

在项目根目录执行：

```bash
npm start
```

开发模式（文件变更后自动重启）：

```bash
npm run dev
```

启动后访问：

- http://localhost:3000

如果需要局域网访问，可修改 `server/data/server.json` 中的 `host` 为 `0.0.0.0`，然后重启服务。

## 项目结构

- `package.json`：项目配置与启动脚本。
- `server/`：服务器端代码。
  - `main.js`：程序入口，读取配置、注册路由并启动服务器。
  - `server.js`：创建 HTTP 服务，输出请求日志，提供统一错误响应。
  - `route.js`：请求分发，处理 API 路由和静态资源。
  - `router.js`：注册业务 API 路由，提供 JSON 请求体读取和 JSON 响应。
  - `mime.js`：根据扩展名返回 MIME 类型。
  - `filepath.js`：路径常量和安全路径解析。
  - `jsonstore.js`：JSON 文件读写、原子写入、集合 CRUD 和对象操作。
  - `modules/`：业务模块。
    - `server.js`：读取和更新服务器配置。
    - `ui.js`：读取和更新 UI 配置，管理本地背景图库。
    - `search.js`：管理搜索配置和搜索引擎。
    - `bookmarks.js`：管理书签。
    - `notes.js`：管理便签。
    - `system.js`：获取系统运行时信息。
  - `data/`：JSON 数据目录。
    - `server.json`：服务器 host/port 配置。
    - `ui.json`：背景和时钟配置。
    - `search.json`：搜索配置和搜索引擎列表。
    - `bookmarks.json`：书签数据。
    - `notes.json`：便签数据。
- `public/`：前端静态资源。
  - `index.html`：起始页页面。
  - `background/`：本地背景图库目录，上传的背景图片也保存于此。
  - `css/`：样式文件。
  - `js/`：前端脚本。
    - `api.js`：接口调用封装。
    - `app.js`：页面初始化、事件和交互逻辑。
    - `dom.js`：DOM 引用集中管理。
    - `render.js`：页面渲染函数。
  - `img/`：基础图片资源。
    - `background.png`：默认背景兜底图。
    - `favicon.ico`：站点图标。
    - `icons.svg`：SVG 图标雪碧图。

## 数据文件说明

### server.json

```json
{
  "host": "localhost",
  "port": 3000
}
```

修改 `host` 和 `port` 后需要重启服务才能生效。

### ui.json

```json
{
  "background": {
    "type": "local",
    "path": "/background/background.png",
    "blur": 0,
    "brightness": 1
  },
  "clock": {
    "format": "24h",
    "showSeconds": false,
    "showDate": true
  }
}
```

字段说明：

- `background.type`：`local` 表示本地图库图片，`remote` 表示网络图片。
- `background.path`：`local` 类型时为 `/background/...` 路径，`remote` 类型时为图片 URL。
- `background.blur`：背景模糊像素值。
- `background.brightness`：背景亮度倍率。
- `clock.format`：`24h` 或 `12h`。
- `clock.showSeconds`：是否显示秒。
- `clock.showDate`：是否显示日期。

### search.json

```json
{
  "defaultEngine": "1",
  "newTab": true,
  "engines": [
    {
      "id": 1,
      "title": "Google",
      "url": "https://www.google.com/search?q=",
      "shortcut": "Alt + 1"
    }
  ]
}
```

`url` 是搜索 URL 前缀，前端将用户关键词通过 `encodeURIComponent` 拼接到 URL 末尾。

### bookmarks.json

```json
{
  "bookmarks": [
    {
      "id": 1,
      "name": "Github",
      "url": "https://github.com",
      "order": 0
    }
  ]
}
```

### notes.json

```json
{
  "content": "",
  "updateAt": "2026-01-01T00:00:00.000Z"
}
```

## API接口

静态资源根目录为 `public`，支持 `GET` 和 `HEAD`，其他方法返回 `405`。

- `GET /`：返回 `public/index.html`。
- `GET /css/*`：CSS 文件。
- `GET /js/*`：JavaScript 文件。
- `GET /img/*`：图片、图标、SVG 文件。
- `GET /background/*`：本地背景图库图片。
- `GET /favicon.ico`：站点图标。

业务接口除特别说明外均使用 JSON 请求体和 JSON 响应。

| 方法 | 路径 | 请求体 | 返回 |
|---|---|---|---|
| GET | `/api/server` | 无 | 服务器配置 `{ host, port }` |
| PUT | `/api/server` | `{ host?, port? }` | 合并后的服务器配置 |
| GET | `/api/ui` | 无 | UI 配置 |
| PUT | `/api/ui` | `{ background?, clock? }` | 合并后的 UI 配置 |
| GET | `/api/background` | 无 | 本地背景图库列表 `[{ name, path }]` |
| POST | `/api/upload/background` | `{ filename, data }` | `{ path }` |
| GET | `/api/search` | 无 | `{ defaultEngine, newTab, engines }` |
| PUT | `/api/search` | `{ defaultEngine?, newTab? }` | 合并后的搜索配置 |
| POST | `/api/search/engines` | `{ title, url, shortcut? }` | 新增的搜索引擎对象 |
| DELETE | `/api/search/engines/:id` | 无 | 被删除的搜索引擎；不存在返回 404 |
| GET | `/api/bookmarks` | 无 | 书签数组 |
| POST | `/api/bookmarks` | `{ name, url }` | 新增书签对象 |
| DELETE | `/api/bookmarks/:id` | 无 | 被删除的书签；不存在返回 404 |
| GET | `/api/notes` | 无 | `{ content, updateAt }` |
| PUT | `/api/notes` | `{ content }` | `{ content, updateAt }` |
| GET | `/api/system` | 无 | `{ pid, nodeVersion, memory, cpu, network }` |

`GET /api/system` 返回结构：

```json
{
  "pid": 12345,
  "nodeVersion": "v22.0.0",
  "memory": {
    "total": 17179869184,
    "used": 8589934592,
    "percent": 50
  },
  "cpu": {
    "usage": 12.3,
    "cores": 8
  },
  "network": {
    "online": true,
    "latencyMs": 5
  }
}
```

`GET /api/background` 返回结构：

```json
[
  {
    "name": "background.png",
    "path": "/background/background.png"
  }
]
```

## 背景图功能说明

背景分为本地图片和网络图片两种模式。

本地模式下，页面会读取 `public/background` 目录中的图片并展示缩略图列表。用户可以从缩略图中选择一张作为背景，也可以上传本地图片到该目录。上传成功后，后端会返回一个 `/background/...` 路径，前端保存该路径到 `ui.json` 的 `background.path`。

网络模式下，用户输入图片 URL，前端将 URL 保存到 `ui.json` 的 `background.path`，页面通过 CSS 加载该远程图片。

两种模式共用模糊和亮度调节参数。保存后，页面会立即预览效果，同时将配置写入 `ui.json`。如果当前本地背景指向的文件已不存在，前端会尝试清除无效背景路径，并回退到默认背景展示。

`POST /api/upload/background` 使用 JSON 传输 base64 图片：

```json
{
  "filename": "photo.png",
  "data": "data:image/png;base64,iVBORw0KGgo..."
}
```

- `data` 可以是不带前缀的 base64，也可以是 `FileReader` 生成的完整 Data URL。
- 支持扩展名：`.png`、`.jpg`、`.jpeg`、`.gif`、`.webp`、`.svg`。
- 图片保存到 `public/background/`。
- 请求体大小上限为 20MB。

## 后端设计说明

- `server/main.js` 是启动入口，负责读取服务器配置、注册 API 路由并启动 HTTP 服务。
- `server/server.js` 创建 HTTP 服务，记录请求日志，捕获请求处理异常并统一返回错误响应。
- `server/route.js` 是请求入口。以 `/api/` 开头的请求进入 API 路由表，其余请求按静态资源处理。
- `server/router.js` 在启动时注册业务路由表，并提供统一的 JSON 响应和 JSON 请求体读取逻辑。
- `server/modules/` 中的模块按业务划分，负责读取数据文件或计算运行时数据。
- `server/jsonstore.js` 提供底层 JSON 文件能力：
  - `readJson` / `writeJson`：JSON 文件读取和原子写入。
  - `list` / `get` / `add` / `update` / `remove`：针对数组型 JSON 数据的集合操作。
  - `readObject` / `saveObject` / `patchObject`：针对对象型 JSON 配置的读取、覆盖和局部合并。
- `server/route.js` 通过 `filepath.js` 中的 `resolveSafePath` 校验静态资源路径，防止目录穿越。

## 限制说明

- 背景图片：本地背景模式仅使用 `public/background` 目录中的图片，背景图片变更、上传后同步和异常回退等场景仍需继续完善。
- 系统信息：前端通过定时轮询 `/api/system` 刷新系统信息，目前间隔为 2 秒；网络探测结果缓存 10 秒，并非实时推送。
- 时间刷新：时钟已按秒或分钟边界对齐刷新，但仍基于本地系统时间，尚未与服务器或网络时间同步。
- 书签和搜索引擎：目前仅支持新增和删除，未提供编辑接口。
- 搜索执行：搜索跳转由前端直接拼接 URL 完成，不经过后端。
- 服务器端口：通过设置页保存的 host/port 需要重启服务后才能生效。
