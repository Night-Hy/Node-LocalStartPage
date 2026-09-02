'use strict'

import fs from 'node:fs/promises';
import path from 'node:path';
import { paths } from './filepath.js';

// data 目录
const DATA_DIR = path.join(paths.dirname, 'data');

// * 通用读写

// 读取 JSON 文件 -> 返回对象; 文件不存在返回 null
export async function readJson(filename) {
    const file = path.join(DATA_DIR, filename);

    try {
        const text = await fs.readFile(file, 'utf-8');
        return JSON.parse(text);
    } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
    }
}

// 写入 JSON 文件 (原子写)
export async function writeJson(filename, data) {
    const file = path.join(DATA_DIR, filename);
    const tmp = file + '.tmp'; // 同目录下的临时文件
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf-8');
    await fs.rename(tmp, file); // 改名覆盖
}

// * 集合型 CRUD: data[listKey] 是数组

// 查: 返回整个数组 (文件或字段不存在时返回空数组，不报错)
export async function list(filename, listKey) {
    const data = await readJson(filename);
    if (!data || !Array.isArray(data[listKey])) return [];
    return data[listKey];
}

// 查单条: 按 id 查找
export async function get(filename, listKey, id) {
    const arr = await list(filename, listKey);
    return arr.find(i => String(i.id) === String(id)) ?? null;
}

// 增: 追加一条，自动生成 id
export async function add(filename, listKey, item) {
    const data = (await readJson(filename)) || {};
    const arr = Array.isArray(data[listKey]) ? data[listKey] : [];
    const ids = arr.map(i => Number(i.id)).filter(n => Number.isFinite(n));
    const id = ids.length ? Math.max(...ids) + 1 : 1;
    const newItem = { id, ...item };
    arr.push(newItem);
    data[listKey] = arr;
    await writeJson(filename, data);
    return newItem; // 返回带 id 的新条目，方便前端回显
}

// 改: 按 id 合并更新 (只覆盖传入的字段，其他字段保留)
export async function update(filename, listKey, id, patch) {
    const data = (await readJson(filename)) || {};
    const arr = Array.isArray(data[listKey]) ? data[listKey] : [];
    const index = arr.findIndex(i => String(i.id) === String(id));
    if (index === -1) return null; // 找不到返回 null
    arr[index] = { ...arr[index], ...patch, id: arr[index].id };
    data[listKey] = arr;
    await writeJson(filename, data);
    return arr[index]; // 返回更新后的条目
}

// 删: 按 id 删除，返回被删除的条目; 找不到返回 null
export async function remove(filename, listKey, id) {
    const data = (await readJson(filename)) || {};
    const arr = Array.isArray(data[listKey]) ? data[listKey] : [];
    const index = arr.findIndex(i => String(i.id) === String(id));
    if (index === -1) return null;
    const [removed] = arr.splice(index, 1);
    data[listKey] = arr;
    await writeJson(filename, data);
    return removed;
}

// * 对象型操作: 整个文件就是一个配置对象

// 读取整个文件 (文件不存在返回 null)
export async function readObject(filename) {
    return readJson(filename);
}

// 整体覆盖保存
export async function saveObject(filename, obj) {
    await writeJson(filename, obj);
}

// 局部合并更新: 只修改传入的字段，其余保留
export async function patchObject(filename, patch) {
    const data = (await readJson(filename)) || {};
    const merged = { ...data, ...patch };
    await writeJson(filename, merged);
    return merged;
}
