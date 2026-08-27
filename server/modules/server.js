'use strict'

import { readObject, patchObject } from "../jsonstore.js";

const DEFAULTS = {
    host: 'localhost',
    port: '3000',
}

// 读取服务器配置 (缺失字段自动用默认值补齐)
export async function getServerConfig() {
    const cfg = (await readObject('server.json')) || {};
    return { ...DEFAULTS, ...cfg };
}

// 更新服务端配置
export async function updateServerConfig(patch) {
    return patchObject('server.json', patch);
}