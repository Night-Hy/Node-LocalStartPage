'use strict'

import { list, add, remove } from '../jsonstore.js';

const BOOKMARKS_FILE = 'bookmarks.json';
const LIST_KEY = 'bookmarks';

// 获取书签列表
export async function getBookmarks() {
    return list(BOOKMARKS_FILE, LIST_KEY);
}

// 新增书签 (校验必须有字段)
export async function addBookmark(item) {
    if (!item?.name || !item?.url) {
        const err = new Error('缺少 name 或 url');
        err.status = 400;
        throw err;
    }
    return add(BOOKMARKS_FILE, LIST_KEY, item);
}

// 删除书签 (找不到返回 null，由 router 转 404)
export async function removeBookmark(id) {
    return remove(BOOKMARKS_FILE, LIST_KEY, id);
}