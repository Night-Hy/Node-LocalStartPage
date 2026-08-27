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

/**
 * 启动 HTTP 服务器
 * 每个请求交给 route.js 的 handleRequest 处理；异常统一由 sendError 兜底
 * @returns {import('http').Server}
 */
export function startServer(port, host) {
    const server = http.createServer(async (req, res) => {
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