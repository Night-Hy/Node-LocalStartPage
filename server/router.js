'use strict'

import { useApiRoutes } from './route.js';

import * as serverApi from './modules/server.js';
import * as uiApi from './modules/ui.js';
import * as searchApi from './modules/search.js';
import * as bookmarksApi from './modules/bookmarks.js';
import * as notesApi from './modules/notes.js';
import * as systemApi from './modules/system.js';

// * HTTP 辅助

// 统一 JSON 响应 (带 Content-Length)
function json(res, status, data) {
    const body = Buffer.from(JSON.stringify(data, null, 2), 'utf-8');
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': body.length,
    });
    res.end(body);
}

// 读取并解析 JSON 请求体; maxBytes 限制大小 (上传接口单独放大)
function readJsonBody(req, maxBytes = 1024 * 1024) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;

        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > maxBytes) {
                const err = new Error('请求体过大');
                err.status = 413;
                reject(err);
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });

        req.on('end', () => {
            if (chunks.length === 0) return resolve({});
            try {
                resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
            } catch {
                const err = new Error('请求体不是合法 JSON');
                err.status = 400;
                reject(err);
            }
        });

        req.on('error', reject);
    });
}

// 抛出带状态码的错误 (由 server.js 的 sendError 统一响应)
function fail(status, message) {
    const err = new Error(message);
    err.status = status;
    throw err;
}

// * 路由表
const routes = [
    // 服务端配置 (data/server.json)
    {
        method: 'GET', path: '/api/server', handler: async (req, res) => {
            json(res, 200, await serverApi.getServerConfig());
        }
    },
    {
        method: 'PUT', path: '/api/server', handler: async (req, res) => {
            json(res, 200, await serverApi.updateServerConfig(await readJsonBody(req)));
        }
    },

    // 页面 UI 配置 (data/ui.json)
    {
        method: 'GET', path: '/api/ui', handler: async (req, res) => {
            json(res, 200, await uiApi.getUi());
        }
    },
    {
        method: 'PUT', path: '/api/ui', handler: async (req, res) => {
            json(res, 200, await uiApi.updateUi(await readJsonBody(req)));
        }
    },

    // 本地背景图库列表
    {
        method: 'GET', path: '/api/background', handler: async (req, res) => {
            json(res, 200, await uiApi.listBackground());
        }
    },

    // 背景图片上传 (base64 JSON，体积限制放大到 20MB)
    {
        method: 'POST', path: '/api/upload/background', handler: async (req, res) => {
            const body = await readJsonBody(req, 20 * 1024 * 1024);
            json(res, 200, await uiApi.uploadBackground(body));
        }
    },

    // 搜索配置 (data/search.json)
    {
        method: 'GET', path: '/api/search', handler: async (req, res) => {
            json(res, 200, await searchApi.getSearchConfig());
        }
    },
    {
        method: 'PUT', path: '/api/search', handler: async (req, res) => {
            json(res, 200, await searchApi.updateSearchConfig(await readJsonBody(req)));
        }
    },
    {
        method: 'POST', path: '/api/search/engines', handler: async (req, res) => {
            json(res, 200, await searchApi.addEngine(await readJsonBody(req)));
        }
    },
    {
        method: 'DELETE', path: '/api/search/engines/:id', handler: async (req, res, params) => {
            const removed = await searchApi.removeEngine(params.id);
            if (!removed) fail(404, '引擎不存在');
            json(res, 200, removed);
        }
    },

    // 书签 (data/bookmarks.json)
    {
        method: 'GET', path: '/api/bookmarks', handler: async (req, res) => {
            json(res, 200, await bookmarksApi.getBookmarks());
        }
    },
    {
        method: 'POST', path: '/api/bookmarks', handler: async (req, res) => {
            json(res, 200, await bookmarksApi.addBookmark(await readJsonBody(req)));
        }
    },
    {
        method: 'DELETE', path: '/api/bookmarks/:id', handler: async (req, res, params) => {
            const removed = await bookmarksApi.removeBookmark(params.id);
            if (!removed) fail(404, '书签不存在');
            json(res, 200, removed);
        }
    },

    // 便签 (data/notes.json)
    {
        method: 'GET', path: '/api/notes', handler: async (req, res) => {
            json(res, 200, await notesApi.getNotes());
        }
    },
    {
        method: 'PUT', path: '/api/notes', handler: async (req, res) => {
            const body = await readJsonBody(req);
            json(res, 200, await notesApi.saveNotes(body.content ?? ''));
        }
    },

    // 系统信息 (运行时计算，不落盘)
    {
        method: 'GET', path: '/api/system', handler: async (req, res) => {
            json(res, 200, await systemApi.getSystemInfo());
        }
    },
];

/**
 * 注册全部 API 接口 (main.js 启动时调用一次)
 */
export function registerRoutes() {
    useApiRoutes(routes);
}