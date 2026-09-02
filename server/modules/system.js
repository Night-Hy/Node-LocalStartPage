'use strict'

import os from 'node:os';
import net from 'node:net';

// CPU 使用率采样：基于 os.cpus() 的时间片差值计算整体 CPU 占用百分比
function readCpuTimes() {
    const cpus = os.cpus();
    if (!Array.isArray(cpus) || cpus.length === 0) return null;

    let idle = 0;
    let total = 0;
    for (const cpu of cpus) {
        for (const key of Object.keys(cpu.times)) total += cpu.times[key];
        idle += cpu.times.idle;
    }
    return { idle, total };
}

let prevCpuTimes = readCpuTimes();
let lastCpuSampleAt = Date.now();

function getCpuUsage() {
    const current = readCpuTimes();
    const cores = os.cpus().length;
    const now = Date.now();

    // 如果距离上次采样太久，先重置基准，下一次请求再返回真实使用率，
    // 避免把“很长一段时间的平均 CPU”当成“当前 CPU 使用率”。
    if (!current || !prevCpuTimes || now - lastCpuSampleAt > 5000) {
        prevCpuTimes = current;
        lastCpuSampleAt = now;
        return { usage: 0, cores };
    }

    const idleDelta = current.idle - prevCpuTimes.idle;
    const totalDelta = current.total - prevCpuTimes.total;
    prevCpuTimes = current;
    lastCpuSampleAt = now;

    const usage = totalDelta > 0
        ? Math.min(100, Math.max(0, Math.round((1 - idleDelta / totalDelta) * 1000) / 10))
        : 0;

    return { usage, cores };
}

function getMemoryUsage() {
    const total = os.totalmem();
    const used = total - os.freemem();
    return {
        total,
        used,
        percent: total > 0 ? Math.round((used / total) * 1000) / 10 : 0,
    };
}

// 网络状态缓存：避免每次系统信息刷新都发起 TCP 探测
const NETWORK_PROBE_INTERVAL = 10000;
let lastNetworkCheck = 0;
let cachedNetwork = { online: true, latencyMs: 0 };

function hasNetworkInterface() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const item of interfaces[name] || []) {
            if (!item.internal && String(item.family).includes('4')) return true;
        }
    }
    return false;
}

function probeNetwork(timeout = 1500) {
    return new Promise((resolve) => {
        const startTime = Date.now();
        const socket = net.createConnection({ host: '223.5.5.5', port: 53 });
        let settled = false;
        let timer;

        const done = (online, latencyMs) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            socket.destroy();
            resolve({ online, latencyMs });
        };

        timer = setTimeout(() => done(false, timeout), timeout);
        socket.once('connect', () => done(true, Date.now() - startTime));
        socket.once('error', () => done(false, 0));
    });
}

async function getNetworkStatus() {
    const now = Date.now();
    if (now - lastNetworkCheck < NETWORK_PROBE_INTERVAL) return cachedNetwork;

    lastNetworkCheck = now;
    if (!hasNetworkInterface()) {
        cachedNetwork = { online: false, latencyMs: 0 };
        return cachedNetwork;
    }

    cachedNetwork = await probeNetwork();
    if (!cachedNetwork.online && hasNetworkInterface()) {
        cachedNetwork = { online: true, latencyMs: 0 };
    }
    return cachedNetwork;
}



// 系统信息 (运行时计算)
export async function getSystemInfo() {
    const [cpu, memory, network] = await Promise.all([
        Promise.resolve(getCpuUsage()),
        Promise.resolve(getMemoryUsage()),
        getNetworkStatus(),
    ]);

    return {
        pid: process.pid,
        nodeVersion: process.version,
        memory,
        cpu,
        network,
    };
}
