'use strict'

import http from 'node:http';

import { handleRequest } from './route.js';

/**
 * 表示一个带有 HTTP 状态码的错误对象
 * 继承自内置 Error，用于在请求错误或业务逻辑中抛出带状态码的异常
 * @class HttpError
 * @extends Error
 * @property {number} status - HTTP 状态码
 */
export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

/**
 * 统一错误响应
 * - 优先读取 err.status; 无 status 时默认 500
 * - 500 及以上不暴露具体错误信息，统一返回 [服务器内部错误]
 * - 支持 err.headers 附加信息头 (如 405 的 Allow)
 */
export function sendError(res, err) {
    const status = err.status || 500;
    const message = status >= 500 ? '服务器内部错误' : err.message || '未知错误';
    const body = Buffer.from(`${status} ${message}\n`, 'utf-8');

    res.writeHead(status, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Length': body.length,
        'X-Content-Type-Options': 'nosniff',
        ...(err.headers || {}),
    });

    res.end(body);
}

// 请求日志
function pad2(n) {
    return String(n).padStart(2, '0');
}

const METHOD_W = 7;   // 方法列宽：GET/POST/PUT/DELETE 都在 3~6 字符内，留 1 空格
const PATH_W = 40;    // 路径列宽：超过的部分截断加省略号，避免撑坏对齐
function logRequest(req, res) {
    const now = new Date();
    const stamp = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

    // 方法列：右补空格到 METHOD_W（GET→"GET    "、POST→"POST   "），使 "->" 对齐
    const method = (req.method || 'GET').toUpperCase().padEnd(METHOD_W);

    // 路径列：先去掉查询串/解码，再补空格到 PATH_W（超长截断）
    let path;
    try {
        path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
        path = req.url || '/';
    }
    const pathCol = path.length > PATH_W
        ? path.slice(0, PATH_W - 1) + '…'
        : path.padEnd(PATH_W);

    res.on('finish', () => {
        console.log(`[${stamp}] ${method}-> ${pathCol} ${res.statusCode}`);
    });
}

/**
 * 启动 HTTP 服务器
 * 每个请求交给 route.js 的 handleRequest 处理；异常统一由 sendError 兜底
 * @returns {import('http').Server}
 */
export function startServer(port, host) {
    const server = http.createServer(async (req, res) => {
        logRequest(req, res);
        try {
            await handleRequest(req, res);
        } catch (err) {
            sendError(res, err);
        }
    });

    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`端口 ${port} 已被占用，请修改 data/server.json 中的 port 后重试`);
        } else {
            console.error('服务器错误', err.message);
        }
        process.exit(1);
    });

    server.listen(port, host, () => {
        console.log(`Server running at http://${host}:${port}`);
    });

    return server;
}