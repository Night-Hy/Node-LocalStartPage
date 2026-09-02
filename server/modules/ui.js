'use strict'

import path from 'node:path';
import fs from 'node:fs/promises';
import { paths } from '../filepath.js';
import { readObject, patchObject } from '../jsonstore.js';

const UI_FILE = 'ui.json';
const BACKGROUND_DIR = path.join(paths.root, 'public', 'background');
const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];

// 读取页面 UI 配置
export async function getUi() {
    return (await readObject(UI_FILE)) || {};
}

// 局部更新页面 UI 配置 (background / clock)
export async function updateUi(patch) {
    return patchObject(UI_FILE, patch);
}

// 列出本地背景图库 (public/background 下的所有图片)
export async function listBackground() {
    await fs.mkdir(BACKGROUND_DIR, { recursive: true });
    const names = await fs.readdir(BACKGROUND_DIR);
    const images = names
        .filter((name) => IMAGE_EXTS.includes(path.extname(name).toLowerCase()))
        .sort();
    return images.map((name) => ({ name, path: `/background/${name}` }));
}

/**
 * 上传背景图片到图库 (显式管理动作; 应用背景只引用路径)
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

    return { path: `/background/${fileName}` };
}