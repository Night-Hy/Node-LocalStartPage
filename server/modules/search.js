'use strict'

import { readObject, patchObject, add, remove } from '../jsonstore.js';

const SEARCH_FILE = 'search.json';
const ENGINE_LIST_KEY = 'engines';

const DEFAULTS = {
    defaultEngine: '1',
    newTab: true,
    engines: [
        { "id": "1", "title": "百度", "url": "https://www.baidu.com/s?wd=", "shortcut": "Alt + 1" },
    ]
};

// 读取搜索配置
export async function getSearchConfig() {
    return (await readObject(SEARCH_FILE)) || DEFAULTS;
}

// 局部更新搜索配置
export async function updateSearchConfig(patch) {
    return patchObject(SEARCH_FILE, patch);
}

// 新增搜索引擎 (校验必要字段)
export async function addEngine(item) {
    if (!item?.title || !item?.url) {
        const err = new Error('缺少 title 或 url');
        err.status = 400;
        throw err;
    }
    return add(SEARCH_FILE, ENGINE_LIST_KEY, item);
}

// 删除搜素引擎 (找不到返回 null)
export async function removeEngine(id) {
    return remove(SEARCH_FILE, ENGINE_LIST_KEY, id);
}