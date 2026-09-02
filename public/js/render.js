import { dom } from './dom.js';

const pad = (n) => String(n).padStart(2, '0');

// TIPS 时钟
export function renderClock(now, { format = '24h', showSeconds = false, showDate = true } = {}) {
    let h = now.getHours();
    const suffix = format === '12h' ? (h >= 12 ? ' 下午' : ' 上午') : '';
    if (format === '12h') h = h % 12 || 12;
    const sec = showSeconds ? ':' + pad(now.getSeconds()) : '';
    dom.clock.textContent = `${pad(h)}:${pad(now.getMinutes())}${sec}${suffix}`;

    if (showDate) {
        const week = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][now.getDay()];
        dom.date.textContent = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${week}`;
    } else {
        dom.date.textContent = '';
    }
}

// TIPS 背景图
export function renderBackground(settings = {}) {
    if (!dom.bg) return;
    if (settings.path) dom.bg.style.backgroundImage = `url("${settings.path.replaceAll('"', '%22')}")`;
    dom.bg.style.filter = `blur(${settings.blur ?? 0}px) brightness(${settings.brightness ?? 1})`;
}

// TIPS 本地背景缩略图横向列表
export function renderBackgroundThumbs(list, selectedPath) {
    dom.bgThumbList.innerHTML = '';
    dom.bgThumbEmpty.hidden = list.length > 0;

    for (const item of list) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bg-thumb' + (item.path === selectedPath ? ' selected' : '');
        btn.dataset.path = item.path;
        btn.title = item.name;

        const img = document.createElement('img');
        img.src = item.path;
        img.alt = item.name;
        img.loading = 'lazy';

        btn.appendChild(img);
        dom.bgThumbList.appendChild(btn);
    }
}

// TIPS 搜索引擎菜单
export function renderEngineMenu(engines) {
    dom.engineMenu.innerHTML = '';
    for (const e of engines) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.engine = e.id;
        btn.innerHTML = '<span class="menu-title"></span><span class="menu-hotkey"></span>';
        btn.querySelector('.menu-title').textContent = e.title;
        btn.querySelector('.menu-hotkey').textContent = e.shortcut || '';
        dom.engineMenu.appendChild(btn);
    }
}

// TIPS 默认引擎下拉框 (设置弹窗)
export function renderEngineSelect(engines, defaultEngine) {
    dom.settingsDefaultEngine.innerHTML = '';
    for (const e of engines) {
        const opt = document.createElement('option');
        opt.value = e.id;
        opt.textContent = e.title;
        dom.settingsDefaultEngine.appendChild(opt);
    }
    dom.settingsDefaultEngine.value = defaultEngine ?? '';
}

// TIPS 引擎设置列表 (设置弹窗)
export function renderEngineSettingsList(engines) {
    dom.engineSettingsList.innerHTML = '';
    for (const e of engines) {
        const div = document.createElement('div');
        const title = document.createElement('span'); title.textContent = e.title;
        const small = document.createElement('small'); small.textContent = e.shortcut || '';
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'icon-btn engine-delete';
        del.title = `删除 ${e.title}`;
        del.dataset.id = e.id;
        del.innerHTML = '<svg class="icon" width="15" height="15" aria-hidden="true"><use href="./img/icons.svg#trash"></use></svg>';
        div.append(title, small, del);
        dom.engineSettingsList.appendChild(div);
    }
}

// TIPS 书签列表
export function renderBookmarks(list) {
    dom.bookmarkList.innerHTML = '';
    for (const b of list) {
        const li = document.createElement('li');

        const a = document.createElement('a');
        a.href = b.url;
        a.target = '_blank';
        a.rel = 'noopener';
        const dot = document.createElement('span'); dot.className = 'dot';
        const name = document.createElement('span'); name.className = 'bm-name'; name.textContent = b.name;
        const url = document.createElement('span'); url.className = 'bm-url';
        try { url.textContent = new URL(b.url).hostname; } catch { url.textContent = b.url; }
        a.append(dot, name, url);

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'icon-btn bookmark-delete';
        del.title = `删除 ${b.name}`;
        del.dataset.id = b.id;
        del.innerHTML = '<svg class="icon" width="15" height="15" aria-hidden="true"><use href="./img/icons.svg#trash"></use></svg>';

        li.append(a, del);
        dom.bookmarkList.appendChild(li);
    }
}

// TIPS 便签
export function renderNote(content) {
    dom.noteInput.value = content || '';
}

// TIPS 系统信息
export function renderSystem(info) {
    dom.sysProcess.textContent = `PID ${info.pid} | Node ${info.nodeVersion}`;
    const mem = info.memory?.percent ?? 0;
    dom.sysMemory.textContent = mem + '%';
    dom.barMemory.style.width = Math.min(Math.max(mem, 0), 100) + '%';
    const cpu = info.cpu?.usage ?? info.cpu?.load ?? 0;
    dom.sysCpu.textContent = cpu + '%';
    dom.barCpu.style.width = Math.min(Math.max(cpu, 0), 100) + '%';
    const online = !!info.network?.online;
    const latency = Number(info.network?.latencyMs) || 0;
    dom.sysNetwork.textContent = online ? `在线 · ${latency}ms` : '离线';
    dom.barNetwork.style.width = online ? `${Math.min(Math.max(latency, 1), 100)}%` : '0%';
}
