'use strict'

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

import { paths, resolveSafePath } from './filepath.js';
import { getMimeType } from './mime.js';

const PUBLIC_DIR = path.join(paths.root, 'public');
const INDEX_FILE = 'index.html';

// API 路由表: 由 router.js 调用 useApiRoutes() 注入; 未注册时为 null
let apiRoutes = null;

/**
 * 注册 API 路由表 (供 router.js 在启动时调用)
 * @param {Array<{method: string, path: string, handler: Function}>} routes
 *  path 支持 ':param' 占位符，如 '/api/bookmarks/:id'
 *  handler 签名: async (req, res, params) => void
 */
export function useApiRoutes(routes) {
    apiRoutes = routes;
}

/**
 * 路径模板匹配: '/api/bookmarks/:id' 匹配 '/api/bookmarks/3 -> { id: '3' }
 */
function matchPattern(pattern, pathname) {
    const p = pattern.split('/');
    const s = pathname.split('/');
    if (p.length !== s.length) return null;
    const params = {};
    for (let i = 0; i < p.length; i++) {
        if (p[i].startsWith(':')) params[p[i].slice(1)] = s[i];
        else if (p[i] !== s[i]) return null;
    }
    return params;
}

// 抛出一个带 HTTP 状态码的错误 (由 server.js 的 sendError 统一处理)
function throwError(status, message, headers) {
    const err = new Error(message);
    err.status = status;
    if (headers) err.headers = headers;
    throw err;
}

/**
 * API 接口分发: 在已注册的路由表中按 [方法 + 路径模板] 匹配
 * 路由表未注册或未匹配到时返回 404
 */
async function handleApi(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();

    if (!apiRoutes) throwError(404, '接口尚未注册 (router.js 未加载)');

    for (const route of apiRoutes) {
        if (route.method !== method) continue;
        const params = matchPattern(route.path, pathname);
        if (params) {
            await route.handler(req, res, params);
            return;
        }
    }
    throwError(404, `接口不存在: ${method} ${pathname}`);
}

/**
 * 静态资源分发
 * - 仅支持 GET / HEAD (其他方法返回 405，带 Allow 头)
 * - 路径 resolveSafePath 防止目录穿越校验 (非法路径 400/403)
 * - 目录自动退回到其下 index.html
 * - 文件不存在 404、无权限 403、其余异常由 server.js 兜底为 500
 */
async function serveStatic(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
        throwError(405, '仅支持 GET / HEAD', { Allow: 'GET, HEAD' });
    }

    let filePath = resolveSafePath(PUBLIC_DIR, pathname);
    let stat;
    try {
        stat = await fsp.stat(filePath);
        if (stat.isDirectory()) {
            filePath = path.join(filePath, INDEX_FILE);
            stat = await fsp.stat(filePath);
        }
    } catch (err) {
        if (err.code === 'ENOENT') throwError(404, '资源不存在');
        if (err.code === 'EACCES') throwError(403, '无权限访问');
        throw err;
    }

    res.writeHead(200, {
        'Content-Type': getMimeType(filePath),
        'Content-Length': stat.size,
        'X-Content-Type-Options': 'nosniff',
    });

    if (method === 'HEAD') {
        res.end();
        return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
}

// 请求入口: 解析并解码到路径 -> 分发到 API 接口或静态资源
export async function handleRequest(req, res) {
    let pathname;
    try {
        pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
        throwError(400, '请求路径编码非法');
    }

    if (pathname.startsWith('/api/')) {
        await handleApi(req, res, pathname);
    } else {
        await serveStatic(req, res, pathname);
    }
}
