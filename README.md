# Node-LocalStartPage

一个基于 Node.js 的本地浏览器起始页。服务端使用 Node.js 原生 `http` 模块，前端使用原生 ES Module，数据以 JSON 文件形式保存在本地，无需数据库。

## 功能

- 时钟与日期：支持 24 小时制 / 12 小时制，可开关秒数和日期显示；刷新会对齐秒或分钟边界，减少定时器漂移。
- 多搜索引擎：内置多个搜索源，可新增、删除搜索引擎；可设置默认引擎和是否在新标签页打开搜索结果。
- 快捷键录制：新增搜索引擎时可录制快捷键，并自动校验页面保留键和已占用的快捷键。
- 搜索执行：前端拼接搜索引擎 URL 后直接跳转，不经过后端搜索接口。
- 书签管理：支持添加和删除书签，点击书签在新标签页打开。
- 便签：文本输入后自动保存，刷新页面后仍可恢复内容。
- 自定义背景：本地背景从 `public/background` 图库中选择，也支持上传图片到图库或使用网络图片 URL；可调节模糊和亮度。
- 页面设置：可修改服务器 host/port、时钟格式、默认搜索引擎、搜索打开方式。
- 系统信息：显示进程 PID、Node 版本、内存、CPU 使用率、网络状态，并定时刷新。
- 零依赖：项目未使用第三方运行时依赖，直接使用 Node.js 内置模块。
- JSON 数据存储：所有业务数据保存在 `server/data` 目录，便于查看、备份和修改。

## 环境要求

- Node.js 22 或更高版本

## 快速开始

项目没有第三方依赖，不需要执行 `npm install`。

```bash
npm start
```

开发模式（文件变更后自动重启）：

```bash
npm run dev
```

启动后访问：

- http://localhost:3000

若需要局域网访问，可修改 `server/data/server.json` 中的 `host` 为 `0.0.0.0`，然后重启服务。

## 自包含发布（Windows 免安装 Node）

项目零依赖，只需把 Node.js 运行时和源码一起发布。发布目录结构如下：

```
NodeLocalStartPage/
├─ Launcher.exe       # 双击启动；后台调用 node.exe，无 cmd 窗口，带系统托盘
├─ node.exe           # Node.js Windows 运行时（官方 zip 中的单文件即可）
├─ app.ico            # 可选：系统托盘图标（.ico 格式）
├─ package.json
├─ README.md
├─ server/            # 后端源码和数据（运行时可读写）
└─ public/            # 前端静态资源
```

打包脚本已内置：

```powershell
# 方式一：自动使用当前 PATH 中的 node.exe（开发环境已装 Node 时）
npm run pack

# 方式二：指定从 Node.js 官方 Windows zip 解压出的 node.exe（推荐用于正式发布）
powershell -ExecutionPolicy Bypass -File scripts\pack.ps1 -NodeExe C:\path\to\node-v22.20.0-win-x64\node.exe
```

脚本会生成：

- `dist/NodeLocalStartPage/`：可直接拷贝到目标 Windows 机器运行的目录
- `dist/NodeLocalStartPage.zip`：可选的压缩包

在目标机器上无需安装 Node.js，双击 `Launcher.exe` 后：

- 不会显示 cmd 窗口；
- 服务会在后台启动；
- 系统托盘会出现图标；
- 不会自动打开浏览器页面；需要打开时，右键托盘选择“打开主页”。

右键托盘图标可以：

- `打开主页`：打开浏览器访问首页
- `打开控制台`：打开一个跟随 `server.log` 的控制台窗口；关闭它不会停止 Node.js 服务；如果已打开，右侧会显示 `√`
- `开机自启`：开启后右侧显示 `√`，Windows 登录时自动启动
- `退出`：退出并停止后台服务

系统托盘图标使用项目根目录下的 `app.ico`。如果没有 `app.ico`，会使用 Windows 默认图标。

> 注意：`server/data` 中的 JSON 文件是运行时数据，请确保部署目录可写；如果部署到 `C:\Program Files` 等受限目录，需要以管理员身份运行或改用普通用户可写目录。


## 项目结构

- `package.json`：项目配置与启动脚本。
- `server/`：服务器端代码。
  - `main.js`：程序入口。读取服务器配置，注册 API 路由，启动 HTTP 服务。
  - `server.js`：创建 HTTP 服务，提供统一错误响应。
  - `route.js`：请求入口分发。`/api/*` 请求交给 API 路由，其余路径作为静态资源处理。
  - `router.js`：注册全部 API 路由，提供 JSON 请求体读取与统一 JSON 响应。
  - `mime.js`：根据扩展名返回 MIME 类型。
  - `filepath.js`：维护路径常量，并提供防目录穿越的安全路径解析。
  - `jsonstore.js`：JSON 文件读写工具。包含原子写入、集合 CRUD、对象型配置读写。
  - `modules/`：业务模块。
    - `server.js`：读取和更新服务器配置。
    - `ui.js`：读取和更新页面 UI 配置，管理本地背景图库。
    - `search.js`：读取和更新搜索配置，管理搜索引擎。
    - `bookmarks.js`：管理书签数据。
    - `notes.js`：管理便签数据。
    - `system.js`：获取运行时系统信息。
  - `data/`：JSON 数据目录。
    - `server.json`：服务端 host/port 配置。
    - `ui.json`：背景和时钟配置。
    - `search.json`：搜索配置与搜索引擎列表。
    - `bookmarks.json`：书签数据。
    - `notes.json`：便签内容。
- `public/`：前端静态资源。
  - `index.html`：起始页 HTML。
  - `background/`：本地背景图库目录，后端上传的背景图片也保存在这里。
  - `css/`：样式文件。
    - `base.css`：基础样式和背景层样式。
    - `search.css`：搜索框和搜索引擎菜单样式。
    - `panels.css`：书签、系统信息、便签面板样式。
    - `dialogs.css`：弹窗样式。
  - `js/`：前端脚本。
    - `api.js`：接口调用封装。
    - `app.js`：页面初始化、事件绑定与交互逻辑。
    - `dom.js`：DOM 元素引用集中管理。
    - `render.js`：页面渲染函数。
  - `img/`：前端基础图片资源。
    - `background.png`：默认背景图，当未配置背景路径时作为 CSS 兜底。
    - `favicon.ico`：站点图标。
    - `icons.svg`：SVG 图标雪碧图。
- `scripts/`：自包含发布脚本与 Launcher 源码。
  - `pack.ps1`：生成 `dist/NodeLocalStartPage` 发布目录和可选 zip。
  - `Launcher.cs`：`Launcher.exe` 的 C# 源码，编译后调用同目录 `node.exe` 启动项目。

## 数据文件说明

### server.json

```json
{
  "host": "localhost",
  "port": 3000
}
```

`host` 和 `port` 修改后需要重启服务才能生效。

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
- `background.path`：`local` 类型时指向 `/background/...` 路径，`remote` 类型时为图片 URL。
- `background.blur`：模糊像素值。
- `background.brightness`：亮度倍率。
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

`url` 是搜索 URL 前缀，前端会将用户关键词通过 `encodeURIComponent` 拼接在 URL 末尾。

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

## API 接口

### 静态资源

静态资源根目录为 `public`。支持 `GET` 和 `HEAD`，其他方法返回 `405`。

- `GET /`：返回 `public/index.html`。
- `GET /css/*`：CSS 文件。
- `GET /js/*`：JavaScript 文件。
- `GET /img/*`：图片、图标、SVG。
- `GET /background/*`：本地背景图库图片。
- `GET /favicon.ico`：站点图标。

### 业务接口

除特别说明外，业务接口均使用 JSON 请求体和 JSON 响应。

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

### 背景上传说明

`POST /api/upload/background` 使用 JSON 传输 base64 图片，避免在零依赖环境中解析 multipart。

```json
{
  "filename": "photo.png",
  "data": "data:image/png;base64,iVBORw0KGgo..."
}
```

- `data` 可以是不带前缀的 base64，也可以是 `FileReader` 生成的完整 Data URL。
- 仅支持 `.png`、`.jpg`、`.jpeg`、`.gif`、`.webp`、`.svg`。
- 上传成功后文件保存在 `public/background/`，返回可访问路径。
- 请求体大小上限为 20MB。

## 后端设计说明

- `server/main.js` 是启动入口。
- `server/server.js` 负责创建 HTTP 服务，捕获请求处理异常并统一返回错误。
- `server/route.js` 是路由入口。以 `/api/` 开头的请求进入 API 路由表，其他请求进入静态资源处理。
- `server/router.js` 在启动时注册业务路由表，所有接口集中在路由表中声明。
- `server/modules/` 中的模块按业务划分，负责读取数据文件或计算运行时数据。
- `server/jsonstore.js` 提供以下能力：
  - `readJson` / `writeJson`：底层 JSON 文件读取和原子写入。
  - `list` / `get` / `add` / `update` / `remove`：针对数组型 JSON 数据的集合操作。
  - `readObject` / `saveObject` / `patchObject`：针对对象型 JSON 配置的读取、覆盖和局部合并。
- `server/route.js` 使用 `resolveSafePath` 校验静态资源路径，避免目录穿越。

## 当前限制与待改进事项

- 背景图片：本地模式当前只使用 `public/background` 目录中存放的图片，页面也会校验当前背景是否仍指向有效文件。背景图片变更、上传后同步和异常回退等场景仍需继续完善。
- 系统信息：前端通过定时轮询 `/api/system` 刷新，目前间隔为 2 秒；网络探测结果会缓存 10 秒。若要实现更实时同步，需要改用 Server-Sent Events、WebSocket 或缩短轮询间隔。
- 时间刷新：时钟已按秒或分钟边界对齐刷新，但基于本地系统时间，尚未与服务器或网络时间做同步。
- 书签和搜索引擎：目前支持新增和删除，暂未提供编辑接口。
- 搜索执行：采用前端直接跳转方式，搜索行为不经过后端。
- 服务器端口：通过设置页保存的 host/port 需要重启服务后才会生效。
