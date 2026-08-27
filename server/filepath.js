'use strict'

import { fileURLToPath } from 'node:url';
import path from 'node:path';

// ES Module - 使用 import.meta.url 推导路径，打包后仍能正确工作
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 项目根目录
const __root = path.resolve(__dirname, '..');
// 入口文件路径
const __main = process.argv[1];

export const paths = {
    // 当前文件绝对路径
    filename: __filename,
    // 当前文件所在目录
    dirname: __dirname,
    // 项目根目录
    root: __root,
    // 入口文件路径
    // ! 注意: pkg/Electron 打包后可能指向 exe 而非 js
    main: __main,
}

// 防止目录穿越: 将请求路径安全解析到 root 目录内，非法路径抛出带 status 的错误
export function resolveSafePath(root, pathname) {
    if (pathname.includes('\0')) {
        const err = new Error('请求路径包含非法字符');
        err.status = 400;
        throw err;
    }

    const segments = pathname.split('/').filter((s) => s.length > 0);
    for (const seg of segments) {
        if (seg === '..' || seg.includes('\\') || seg.includes(':')) {
            const err = new Error('禁止访问');
            err.status = 403;
            throw err;
        }
    }

    const filePath = path.join(root, ...segments);
    const resolvedRoot = path.resolve(root);
    const resolvedFile = path.resolve(filePath);
    if (resolvedFile !== resolvedRoot && !resolvedFile.startsWith(resolvedRoot + path.sep)) {
        const err = new Error('禁止访问');
        err.status = 403;
        throw err;
    }
    return filePath;
}