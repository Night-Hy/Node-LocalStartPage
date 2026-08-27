'use strict'

import { readObject, saveObject } from '../jsonstore.js';

const NOTES_FILE = 'notes.json';

// 读取便签
export async function getNotes() {
    return (await readObject(NOTES_FILE)) || { content: '', updateAt: '' };
}

// 保存便签 (自动更新 updateAt)
export async function saveNotes(content) {
    const data = {
        content: String(content ?? ''),
        updateAt: new Date().toISOString(),
    };
    await saveObject(NOTES_FILE, data);
    return data;
}