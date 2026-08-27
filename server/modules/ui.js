'use strict'

import path from 'node:path';
import fs from 'node:fs/promises';
import { paths } from '../filepath.js';
import { readObject, patchObject } from '../jsonstore.js';

const UI_FILE = 'ui.json';
const BACKGROUND_DIR = path.join(paths.root, 'public', 'img', 'backgrounds');
const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];

// 读取页面 UI 配置
export async function getUi() {
    return (await readObject(UI_FILE)) || {};
}

// 局部更新页面 UI 配置 (background / clock)
export async function updateUi(patch) {
    return patchObject(UI_FILE, patch);
}

/**
 * 背景图片上传 (base64 JSON: {filename, data})
 * - 兼容前端 FileReader 的 data URL 前缀 (data:image/png;base64,xxx)
 * - 仅允许图片扩展名；文件写入 public/img/backgrounds/
 * - 返回可访问路径，由前端随后 PUT /api/ui 写入配置
 */
export async function uploadBackground({ filename, data }) {
    if (!filename || !data) {
        const err = new Error('缺少 filename 或 data');
        err.status = 400;
        throw err;
    }

    const ext = path.extname(filename).toLowerCase();
    if (!IMAGE_EXTS.includes(ext)) {
        const err = new Error('仅支持图片文件');
        err.status = 400;
        throw err;
    }

    // 去掉 data URL 前缀 (如果前端传的是完整 data URL)
    const base64 = String(data).replace(/^data:image\/\w+;base64,/, '');

    await fs.mkdir(BACKGROUND_DIR, { recursive: true });
    const fileName = `bg-${Date.now()}${ext}`;
    await fs.writeFile(path.join(BACKGROUND_DIR, fileName), Buffer.from(base64, 'base64'));

    return { path: `/img/backgrounds/${fileName}` };
}