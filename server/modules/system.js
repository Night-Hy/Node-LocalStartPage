'use strict'

import os from 'node:os';

// 系统信息 (运行时计算)
export async function getSystemInfo() {
    const totalMem = os.totalmem();
    const usedMem = totalMem - os.freemem();

    return {
        pid: process.pid,
        nodeVersion: process.version,
        uptime: Math.floor(process.uptime()),
        memory: {
            total: totalMem,
            used: usedMem,
            percent: totalMem > 0 ? Math.round((usedMem / totalMem) * 1000) / 10 : 0,
        },
        cpu: {
            // ! Windows 上 os.loadavg() 恒为 0；真实采样需要 process.cpuUsage() 计算
            load: os.loadavg()[0] ?? 0,
        },
        network: {
            online: true,
            latencyMs: 0, // ! 暂无可靠零依赖方案，先返回估算值
        },
    };
}