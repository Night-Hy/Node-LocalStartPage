# Node-LocalStartPage

一个基于 Node.js 的本地浏览器起始页（Start Page / 新标签页）。它使用纯 Node.js 编写 HTTP 服务器，零第三方依赖，以 JSON 文件作为存储，提供时钟、搜索、书签、便签、系统信息、背景设置等常用功能。

## 功能特性

- 🕐 时钟与日期：支持 12/24 小时制、秒显示、日期开关
- 🔍 多搜索引擎：内置多个搜索引擎，支持新增/删除、默认引擎、新标签页打开、`Alt + 数字` 快捷键
- 🔖 书签管理：添加/删除书签，以列表形式展示
- 📝 便签：自动保存，数据持久化到 JSON
- 🖼️ 自定义背景：支持本地图片上传或网络图片 URL，可调节模糊和亮度
- ⚙️ 页面设置：修改服务器 host/port、时钟格式、默认搜索引擎、新标签页行为
- 🖥️ 系统信息：显示进程 PID、Node 版本、运行时间、内存、CPU、网络状态
- 📦 零依赖：无需 `npm install`，使用 Node.js 原生模块
- 💾 JSON 数据存储：所有用户数据保存在 `server/data` 下，便于备份和迁移

## 快速开始

环境要求：Node.js >= 22

```bash
# 克隆/进入项目目录后直接启动
npm start

# 或使用开发模式（文件变更自动重启）
npm run dev
```

启动后默认访问：

- http://localhost:3000
- 若 `server/data/server.json` 中的 host 配置为 `0.0.0.0`，也可通过本机局域网 IP 访问

## 项目结构

```
Node-LocalStartPage/
│
├── package.json                 # 项目配置与启动脚本
├── README.md
│
├── server/                      # 服务器端
│   ├── main.js                  # 入口：读取配置 → 注册路由 → 启动服务器
│   ├── server.js                # HTTP 服务器核心与统一错误出口
│   ├── route.js                 # 请求路由：API 分发、静态资源、安全路径解析
│   ├── router.js                # API 路由表：注册所有 /api/* 接口
│   ├── mime.js                  # MIME 工具：扩展名 → Content-Type
│   ├── filepath.js              # 路径工具：路径常量与防目录穿越
│   ├── jsonstore.js             # JSON 通用读写：原子写、集合 CRUD、对象操作
│   │
│   ├── modules/                 # 业务模块
│   │   ├── server.js            # 服务端配置业务 → data/server.json
│   │   ├── ui.js                # 页面 UI / 背景上传业务 → data/ui.json
│   │   ├── search.js            # 搜索业务 → data/search.json
│   │   ├── bookmarks.js         # 书签业务 → data/bookmarks.json
│   │   ├── notes.js             # 便签业务 → data/notes.json
│   │   └── system.js            # 系统信息业务（运行时计算，不落盘）
│   │
│   └── data/                    # JSON 数据目录
│       ├── server.json          # 服务端配置（host/port）
│       ├── ui.json              # 页面 UI 配置（背景/时钟）
│       ├── search.json          # 搜索配置（默认引擎/引擎列表）
│       ├── bookmarks.json       # 书签数据
│       └── notes.json           # 便签数据
│
└── public/                      # 前端静态资源
    ├── index.html               # 起始页页面
    ├── css/
    │   ├── base.css             # 基础样式
    │   ├── search.css           # 搜索框样式
    │   ├── panels.css           # 面板样式（书签/系统信息/便签）
    │   └── dialogs.css          # 弹窗样式
    ├── js/
    │   ├── app.js               # 页面操作：渲染、事件、交互
    │   ├── api.js               # 接口调用层：统一封装 fetch
    │   ├── dom.js               # DOM 引用统一管理
    │   └── render.js            # 渲染函数
    └── img/
        ├── background.png       # 默认背景图片
        ├── favicon.ico          # 站点图标
        ├── icons.svg            # 图标雪碧图
        └── backgrounds/         # 本地背景上传目录（运行时自动创建）
```

## 数据文件

所有数据均为 JSON 格式，位于 `server/data/` 目录。

### server.json

```json
{
  "host": "0.0.0.0",
  "port": 3000
}
```

> 修改 `host` / `port` 会写入配置文件，需要重启服务后生效。

### ui.json

```json
{
  "background": {
    "type": "local",
    "path": "/img/backgrounds/bg-xxx.png",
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

- `background.type`：`local`（本地文件）或 `remote`（网络图片）
- `background.path`：本地路径或远程 URL
- `background.blur`：模糊像素值
- `background.brightness`：亮度倍率
- `clock.format`：`24h` 或 `12h`
- `clock.showSeconds`：是否显示秒
- `clock.showDate`：是否显示日期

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

| 方法 | 路径 | 说明 |
|---|---|---|
| GET/HEAD | `/` | 返回 `public/index.html` |
| GET/HEAD | `/css/*` | 样式文件 |
| GET/HEAD | `/js/*` | 前端脚本 |
| GET/HEAD | `/img/*` | 图片、图标、SVG 等 |
| GET/HEAD | `/favicon.ico` | 站点图标 |

静态资源仅支持 `GET` / `HEAD`，其他方法返回 `405`。

### 业务接口

所有业务接口以 `/api/` 开头，请求/响应均为 JSON。

| 方法 | 路径 | 请求体 | 返回 |
|---|---|---|---|
| GET | `/api/server` | — | `{ host, port }` |
| PUT | `/api/server` | `{ host?, port? }` | 合并后的服务器配置 |
| GET | `/api/ui` | — | UI 配置 |
| PUT | `/api/ui` | `{ background?, clock? }` | 合并后的 UI 配置 |
| POST | `/api/upload/background` | `{ filename, data }` | `{ path }` |
| GET | `/api/search` | — | `{ defaultEngine, newTab, engines }` |
| PUT | `/api/search` | `{ defaultEngine?, newTab? }` | 合并后的搜索配置 |
| POST | `/api/search/engines` | `{ title, url, shortcut? }` | 新增引擎（含 id） |
| DELETE | `/api/search/engines/:id` | — | 被删除的引擎；不存在返回 404 |
| GET | `/api/bookmarks` | — | 书签数组 |
| POST | `/api/bookmarks` | `{ name, url }` | 新增书签（含 id） |
| DELETE | `/api/bookmarks/:id` | — | 被删除的书签；不存在返回 404 |
| GET | `/api/notes` | — | `{ content, updateAt }` |
| PUT | `/api/notes` | `{ content }` | `{ content, updateAt }` |
| GET | `/api/system` | — | `{ pid, nodeVersion, uptime, memory, cpu, network }` |

#### 背景上传说明

`POST /api/upload/background` 使用 JSON 传输 base64 图片数据，避免零依赖下手写 multipart 解析。

```json
{
  "filename": "photo.png",
  "data": "data:image/png;base64,iVBORw0KGgo..."
}
```

- `data` 可以是不带前缀的 base64，也可以是 `FileReader` 生成的完整 Data URL
- 仅允许常见图片扩展名：`.png`、`.jpg`、`.jpeg`、`.gif`、`.webp`、`.svg`
- 文件会保存到 `public/img/backgrounds/`，接口返回可访问路径
- 请求体大小上限为 20MB

## 后端设计

### 请求处理流程

```
main.js
  └─ server.js 启动 HTTP 服务
       └─ route.js 解析请求
            ├─ /api/*  →  router.js 注册的 API 路由表
            │             └─ modules/* 业务模块
            │                   └─ jsonstore.js 读写 JSON
            └─ 其他路径 → 静态资源（public/ 目录）
```

### jsonstore.js 设计

```
jsonstore.js
├── 底层：readJson / writeJson          # 文件读写，写入使用原子写
├── 集合型 CRUD：list / get / add / update / remove
│        # 针对 data[listKey] 是数组的文件（如 bookmarks.json）
└── 对象型操作：readObject / saveObject / patchObject
         # 针对整个文件就是一个配置对象的文件（如 server.json、ui.json）
```

## 已知说明与限制

- **搜索执行**：采用前端直连方案，由前端拼接搜索引擎 URL 后跳转，不经过后端接口
- **系统信息**：Windows 上 `os.loadavg()` 恒为 0，当前 CPU 显示的是简化值；如需真实 CPU 占用，需要后续基于 `process.cpuUsage()` 采样计算
- **网络延迟**：暂无可靠零依赖探测方案，当前先返回估算值 `0`
- **编辑能力**：目前书签和搜索引擎支持新增/删除，暂未提供编辑接口；后续可在现有 `jsonstore.js` 的 `update` 基础上扩展
- **端口修改**：通过设置页修改 host/port 只会保存配置，需要重启服务才能生效

## 待改进事项

1. 背景图片改变还存在问题，后续改为只本地图片模式下只使用指定路径下存放的图片
2. 系统信息刷新还未实现实时同步，需要改为实时刷新
3. 时间存在刷新和同步问题，还需更改业务代码