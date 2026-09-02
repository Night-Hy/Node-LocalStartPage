import { uiApi, searchApi, bookmarksApi, notesApi, systemApi, serverApi } from './api.js';
import { dom } from './dom.js';
import {
    renderClock, renderBackground, renderEngineMenu, renderEngineSelect,
    renderEngineSettingsList, renderBookmarks, renderNote, renderSystem,
    renderBackgroundThumbs,
} from './render.js';

// * 全局状态
let engines = [];
let currentEngineId = null;
let searchNewTab = true;
let clock = { format: '24h', showSeconds: false, showDate: true };
let currentBackground = {};

// TIPS 工具
function debounce(fn, delay = 1200) {
    let timer = null;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

// TIPS 引擎状态
function getEngine(id) {
    return engines.find((e) => String(e.id) === String(id)) || engines[0];
}
function setEngine(id) {
    const engine = getEngine(id);
    if (!engine) return;
    currentEngineId = engine.id;
    dom.engineTitle.textContent = engine.title;
    renderEngineMenu(engines);
}

// TIPS 数据加载编排
let clockTimer = null;
let systemLoading = false;

function tick() {
    renderClock(new Date(), clock);
}

// 参考 CK/time.js 的对齐逻辑：
// 显示秒时对齐到下一秒边界；不显示秒时对齐到下一分钟边界，
// 避免 setInterval 固定间隔造成的累积漂移。
function scheduleClock() {
    if (clockTimer) clearTimeout(clockTimer);

    const now = new Date();
    const delay = clock.showSeconds
        ? 1000 - now.getMilliseconds()
        : (60 - now.getSeconds()) * 1000 - now.getMilliseconds();

    clockTimer = setTimeout(() => {
        tick();
        scheduleClock();
    }, Math.max(delay, 1));
}

function startClock() {
    if (clockTimer) clearTimeout(clockTimer);
    tick();
    scheduleClock();
}

async function loadBookmarks() {
    renderBookmarks(await bookmarksApi.getList());
}

async function loadSystem() {
    if (systemLoading) return;
    systemLoading = true;
    try {
        const info = await systemApi.getInfo();
        renderSystem(info);
    } catch (err) {
        console.error('系统信息刷新失败:', err);
    } finally {
        systemLoading = false;
    }
}



async function init() {
    try {
        const [ui, sc, notes, sys, bgs] = await Promise.all([
            uiApi.get(),
            searchApi.getConfig(),
            notesApi.get(),
            systemApi.getInfo(),
            uiApi.listBackground(),
        ]);

        // 背景
        currentBackground = ui.background || {};
        sanitizeCurrentBackground(bgs);
        renderBackground(currentBackground);
        // 时钟
        clock.format = ui.clock?.format || ui.clock?.forma || '24h';
        clock.showSeconds = !!ui.clock?.showSeconds;
        clock.showDate = ui.clock?.showDate !== false;
        // 搜索
        engines = sc.engines || [];
        searchNewTab = !!sc.newTab;
        renderEngineSelect(engines, sc.defaultEngine);
        renderEngineSettingsList(engines);
        setEngine(sc.defaultEngine);
        // 便签
        renderNote(notes.content);
        // 系统信息
        renderSystem(sys);
        // 书签
        await loadBookmarks();
    } catch (err) {
        console.error('初始化失败:', err);
    }

    startClock();
    setInterval(loadSystem, 2000);
}

// TIPS 搜索引擎下拉
function closeEngineMenu() {
    dom.engineMenu?.classList.remove('show');
    dom.engineBtn?.classList.remove('open');
    dom.engineBtn?.setAttribute('aria-expanded', 'false');
}
dom.engineBtn?.setAttribute('aria-expanded', 'false');
dom.engineBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    const isOpen = dom.engineMenu.classList.toggle('show');
    dom.engineBtn.classList.toggle('open', isOpen);
    dom.engineBtn.setAttribute('aria-expanded', String(isOpen));
});
dom.engineMenu?.addEventListener('click', (event) => {
    const option = event.target.closest('button[data-engine]');
    if (!option) return;
    setEngine(option.dataset.engine);
    closeEngineMenu();
});
document.addEventListener('click', (event) => {
    if (!event.target.closest('.engine-wrap')) closeEngineMenu();
});

// TIPS 搜索执行
function doSearch() {
    const keyword = dom.searchInput.value.trim();
    if (!keyword) return;
    const engine = getEngine(currentEngineId);
    if (!engine) return;
    const url = engine.url + encodeURIComponent(keyword);
    if (searchNewTab) window.open(url, '_blank');
    else window.location.href = url;
}
dom.searchBtn?.addEventListener('click', doSearch);
dom.searchInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') doSearch();
});

// 快捷键录制
const shortcutRecorder = { active: false, input: null };
const MODIFIER_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta']);

const KEY_DISPLAY = {
    ' ': 'Space',
    Enter: 'Enter',
    Tab: 'Tab',
    Backspace: 'Backspace',
    Delete: 'Delete',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
    CapsLock: 'CapsLock',
};

// 将 keydown 事件格式化为 "Ctrl + Shift + K" 形式
function formatShortcut(event) {
    const parts = [];
    if (event.ctrlKey) parts.push('Ctrl');
    if (event.altKey) parts.push('Alt');
    if (event.shiftKey) parts.push('Shift');
    if (event.metaKey) parts.push('Win');

    let key = event.key;
    if (/^[a-z]$/.test(key)) key = key.toUpperCase();
    if (KEY_DISPLAY[key]) key = KEY_DISPLAY[key];

    parts.push(key);
    return parts.join(' + ');
}

// 快捷键规范化: 去除空格和大写，用于比较
function normalizeShortcut(str) {
    return String(str || '').replace(/\s+/g, '').toUpperCase();
}

// 页面内置保留键，不可被引擎占用
const RESERVED_SHORTCUTS = new Set(['/', 'ESC', 'CTRL+BACKSPACE']);

function startRecorderShortcut(input) {
    shortcutRecorder.active = true;
    shortcutRecorder.input = input;
    input.value = '';
    input.placeholder = '按下快捷键... (ESC取消)';
    input.classList.add('recording');
    input.focus();
}

function stopRecorderShortcut(cancel = false) {
    if (!shortcutRecorder.active) return;
    shortcutRecorder.active = false;
    const input = shortcutRecorder.input;
    input?.classList.remove('recording', 'conflict');
    if (cancel) input.value = '';
    input.placeholder = '点击后按下快捷键 (ESC取消)';
    shortcutRecorder.input = null;
}

// TIPS 键盘快捷键
document.addEventListener('keydown', (event) => {
    // 录制模式: 优先拦截所有按键
    if (shortcutRecorder.active) {
        event.preventDefault();
        event.stopPropagation();

        if (event.key === 'Escape') { // ESC 取消录制
            stopRecorderShortcut(true);
            return;
        }
        if (MODIFIER_KEYS.has(event.key)) return; // 单独按 Ctrl/Alt/Shift 不做记录，等待组合

        const combo = formatShortcut(event);
        const normalized = normalizeShortcut(combo);

        // 保留键不可占用
        if (RESERVED_SHORTCUTS.has(normalized)) {
            shortcutRecorder.input.value = '';
            shortcutRecorder.input.placeholder = `[${combo}] 是页面保留快捷键，请换一个 (ESC取消)`;
            return;
        }

        // 去重: 不允许设置已被占用的快捷键 (规范化比较，兼容空格/大小写差异)
        if (engines.some((e) => normalizeShortcut(e.shortcut) === normalized)) {
            shortcutRecorder.input.value = '';
            shortcutRecorder.input.placeholder = `[${combo}] 已被使用，请重新按下 (ESC取消)`;
            shortcutRecorder.input.classList.add('conflict');
            return; // 保持录制状态，等待用户换一个组合
        }

        shortcutRecorder.input.value = combo;
        shortcutRecorder.input.classList.remove('conflict');
        stopRecorderShortcut();
        return;
    }

    const tag = event.target.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || event.target.isContentEditable;

    // Esc 关闭引擎下拉
    //TIPS 保留键
    if (event.key === 'Escape') {
        closeEngineMenu();
        return;
    }

    // '/' 聚焦搜索框（输入状态下不触发）
    //TIPS 保留键
    if (event.key === '/' && !typing) {
        event.preventDefault();
        dom.searchInput?.focus();
        return;
    }

    // Ctrl + Backspace 清空当前聚焦的输入框
    //TIPS 保留键
    if (event.key === 'Backspace' && event.ctrlKey && typing) {
        event.preventDefault();
        event.target.value = '';
        return;
    }

    // 引擎快捷键: 按配置的 shortcut 值匹配 (输入状态下不触发)
    if (!typing) {
        const combo = normalizeShortcut(formatShortcut(event));
        const matched = engines.find((e) => normalizeShortcut(e.shortcut) === combo);
        if (matched) {
            event.preventDefault();
            setEngine(matched.id);
            closeEngineMenu();
        }
    }
});

// TIPS 书签弹窗
dom.addBookmark?.addEventListener('click', () => dom.bookmarkDialog?.showModal());
dom.closeBookmarkDialog?.addEventListener('click', () => dom.bookmarkDialog?.close());
dom.cancelBookmarkDialog?.addEventListener('click', () => dom.bookmarkDialog?.close());
dom.bookmarkDialog?.addEventListener('click', (event) => {
    if (event.target === dom.bookmarkDialog) dom.bookmarkDialog.close();
});
dom.bookmarkForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = dom.bookmarkName.value.trim();
    const url = dom.bookmarkUrl.value.trim();
    if (!name || !url) return;
    await bookmarksApi.add(name, url);
    dom.bookmarkName.value = '';
    dom.bookmarkUrl.value = '';
    dom.bookmarkDialog.close();
    loadBookmarks();
});
dom.bookmarkList?.addEventListener('click', async (event) => {
    const btn = event.target.closest('.bookmark-delete');
    if (!btn) return;
    event.preventDefault();
    await bookmarksApi.remove(btn.dataset.id);
    btn.closest('li')?.remove();
});

// TIPS 便签自动保存
const saveNote = debounce(async () => {
    dom.noteHint.textContent = '保存中…';
    await notesApi.save(dom.noteInput.value);
    dom.noteHint.textContent = '已自动保存';
});
dom.noteInput?.addEventListener('input', saveNote);

// TIPS 更换背景
let bgType = 'local'; // 当前选项卡: local | remote
let bgLocalList = []; // 本地图库列表
let selectedBgPath = ''; // 当前选中的本地图片路径
let backgroundSnapshot = null;

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function getBgAdjust() {
    return {
        blur: Number(dom.backgroundBlur?.value || 0),
        brightness: Number(dom.backgroundBrightness?.value || 1),
    };
}

function syncBgAdjustLabels() {
    dom.backgroundBlurValue.textContent = `${dom.backgroundBlur.value}px`;
    dom.backgroundBrightnessValue.textContent = `${Math.round(dom.backgroundBrightness.value * 100)}%`;
}

// TIPS 复用图库的提示元素（#bgThumbEmpty）做临时提示
let bgHintTimer = null;
function showBgHint(text) {
    clearTimeout(bgHintTimer);
    dom.bgThumbEmpty.hidden = false;
    dom.bgThumbEmpty.textContent = text;
    bgHintTimer = setTimeout(() => {
        if (bgLocalList.length) {
            dom.bgThumbEmpty.hidden = true; // 图库有图 → 恢复隐藏
        } else {
            dom.bgThumbEmpty.textContent = '图库为空，请先上传图片'; // 图库空 → 恢复原文案
        }
    }, 2000);
}

// TIPS 预览: 本地用选中图，网络用 URL，没图时只应用模糊/亮度
function previewBackground() {
    const adjust = getBgAdjust();
    const path = bgType === 'local' ? selectedBgPath : dom.backgroundUrl.value.trim();
    renderBackground(path ? { ...adjust, path } : adjust);
}

// TIPS 选项卡切换
function switchBgTab(type) {
    bgType = type;
    dom.bgTabs.forEach((tab) => {
        const active = tab.dataset.bgtype === type;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
    });
    dom.bgLocalView.hidden = type !== 'local';
    dom.bgRemoteView.hidden = type !== 'remote';
    if (type === 'local' && bgLocalList.length === 0) loadBgLibrary();
}
dom.bgTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchBgTab(tab.dataset.bgtype));
});

// TIPS 加载本地图库
async function loadBgLibrary() {
    try {
        bgLocalList = await uiApi.listBackground();
    } catch (err) {
        bgLocalList = [];
        console.error('加载背景图库失败:', err);
    }
    renderBackgroundThumbs(bgLocalList, currentBackground.path);
}

// TIPS 校验当前背景是否仍指向有效的图库文件，无效则回退默认背景
function sanitizeCurrentBackground(list) {
    if (currentBackground.type === 'local' && currentBackground.path &&
        !list.some((i) => i.path === currentBackground.path)) {
        currentBackground = { ...currentBackground, path: '' };
        renderBackground(currentBackground);
    }
}

// TIPS 点击缩略图: 选中 + 预览
dom.bgThumbList?.addEventListener('click', (event) => {
    const thumb = event.target.closest('.bg-thumb');
    if (!thumb) return;
    selectedBgPath = thumb.dataset.path;
    renderBackgroundThumbs(bgLocalList, selectedBgPath); // 重渲染高亮选中
    previewBackground();
});

// TIPS 上传图片到图库
dom.bgUploadBtn?.addEventListener('click', () => dom.backgroundFile?.click());
dom.backgroundFile?.addEventListener('change', async () => {
    const file = dom.backgroundFile.files?.[0];
    if (!file) return;
    try {
        const dataUrl = await readFileAsDataUrl(file);
        const res = await uiApi.uploadBackground(file.name, dataUrl);
        dom.backgroundFile.value = '';
        await loadBgLibrary();
        selectedBgPath = res.path; // 上传后自动选中
        renderBackgroundThumbs(bgLocalList, selectedBgPath);
        previewBackground();
    } catch (err) {
        console.error('上传背景失败: ', err);
    }
});

// TIPS 打开弹窗
dom.bgSettingBtn?.addEventListener('click', () => {
    backgroundSnapshot = { ...currentBackground, ...getBgAdjust() };

    dom.backgroundBlur.value = currentBackground.blur ?? 0;
    dom.backgroundBrightness.value = currentBackground.brightness ?? 1;
    syncBgAdjustLabels();

    const savedType = currentBackground.type === 'remote' ? 'remote' : 'local';
    selectedBgPath = currentBackground.type === 'local' ? (currentBackground.path || '') : '';
    dom.backgroundUrl.value = currentBackground.type === 'remote' ? (currentBackground.path || '') : '';

    switchBgTab(savedType);
    dom.backgroundDialog?.showModal();
});

// TIPS 关闭/取消
dom.backgroundDialog?.addEventListener('click', (event) => {
    if (event.target === dom.backgroundDialog) dom.backgroundDialog.close();
});
dom.closeBackgroundDialog?.addEventListener('click', () => dom.backgroundDialog?.close());
dom.cancelBackgroundDialog?.addEventListener('click', () => {
    if (backgroundSnapshot) renderBackground(backgroundSnapshot);   // 还原
    dom.backgroundDialog?.close();
});

// TIPS 模糊/亮度实时预览
[dom.backgroundBlur, dom.backgroundBrightness].forEach((control) => {
    control?.addEventListener('input', () => {
        syncBgAdjustLabels();
        previewBackground();
    });
});

// TIPS 应用 (保存到后端)
dom.backgroundForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const adjust = getBgAdjust();
    let type = bgType;
    let path = '';

    if (type === 'local') {
        if (selectedBgPath) {
            path = selectedBgPath;
        }
        else if (currentBackground.type === 'local') {
            path = currentBackground.path || '';
            if (!path) return;
        } else {
            showBgHint('请先点击选择一张背景图');
            return;
        }
    } else {
        path = dom.backgroundUrl.value.trim();
        if (!path) return;
    }

    const settings = { type, path, blur: adjust.blur, brightness: adjust.brightness };
    currentBackground = settings;
    await uiApi.update({ background: settings });
    renderBackground(settings);
    dom.backgroundDialog.close();
});

// TIPS 设置弹窗
async function openSettingsDialog() {
    const [srv, ui, sc] = await Promise.all([
        serverApi.get(),
        uiApi.get(),
        searchApi.getConfig(),
    ]);

    // 服务器
    dom.settingsHost.value = srv.host || '';
    dom.settingsPort.value = srv.port ?? '';
    // 时钟
    clock.format = ui.clock?.format || ui.clock?.forma || '24h';
    clock.showSeconds = !!ui.clock?.showSeconds;
    clock.showDate = ui.clock?.showDate !== false;
    const fmtRadio = dom.clockFormatRadios.find((r) => r.value === clock.format);
    if (fmtRadio) fmtRadio.checked = true;
    dom.settingsShowSeconds.checked = clock.showSeconds;
    dom.settingsShowDate.checked = clock.showDate;
    // 搜索
    renderEngineSelect(engines, sc.defaultEngine);
    dom.settingsNewTab.checked = !!sc.newTab;
    renderEngineSettingsList(engines);

    dom.settingsDialog.showModal();
}
dom.appSettingBtn?.addEventListener('click', openSettingsDialog);
dom.closeSettingsDialog?.addEventListener('click', () => dom.settingsDialog?.close());
dom.cancelSettingsDialog?.addEventListener('click', () => dom.settingsDialog?.close());
dom.settingsDialog?.addEventListener('click', (event) => {
    if (event.target === dom.settingsDialog) dom.settingsDialog.close();
});

// 设置保存
dom.settingsForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const host = dom.settingsHost.value.trim();
    const port = Number(dom.settingsPort.value);
    if (port >= 1 && port <= 65535) await serverApi.update({ host, port });

    clock.format = dom.clockFormatRadios.find((r) => r.checked)?.value || '24h';
    clock.showSeconds = dom.settingsShowSeconds.checked;
    clock.showDate = dom.settingsShowDate.checked;
    await uiApi.update({
        clock: { format: clock.format, showSeconds: clock.showSeconds, showDate: clock.showDate },
    });

    const defaultEngine = dom.settingsDefaultEngine.value;
    searchNewTab = dom.settingsNewTab.checked;
    await searchApi.updateConfig({ defaultEngine, newTab: searchNewTab });
    setEngine(defaultEngine);

    startClock();
    dom.settingsDialog.close();
});

// TIPS 引擎编辑 (设置弹窗内)
dom.showEngineEditor?.addEventListener('click', () => {
    dom.engineEditor.hidden = false;
    dom.showEngineEditor.hidden = true;
    dom.engineEditor.querySelector('input')?.focus();
});
dom.cancelEngineEditor?.addEventListener('click', () => {
    dom.engineEditor.hidden = true;
    dom.showEngineEditor.hidden = false;
});
dom.saveEngineEditor?.addEventListener('click', async () => {
    const title = dom.newEngineTitle.value.trim();
    const url = dom.newEngineUrl.value.trim();
    const shortcut = dom.newEngineShortcut.value.trim();
    if (!title || !url) return;

    await searchApi.addEngine({ title, url, shortcut });
    dom.newEngineTitle.value = '';
    dom.newEngineUrl.value = '';
    dom.newEngineShortcut.value = '';
    dom.engineEditor.hidden = true;
    dom.showEngineEditor.hidden = false;

    const sc = await searchApi.getConfig();
    engines = sc.engines || [];
    renderEngineMenu(engines);
    renderEngineSelect(engines, sc.defaultEngine);
    renderEngineSettingsList(engines);
});
// 删除引擎（事件委托在容器上，重渲染后依然生效）
dom.engineSettingsList?.addEventListener('click', async (event) => {
    const btn = event.target.closest('.engine-delete');
    if (!btn) return;
    await searchApi.removeEngine(btn.dataset.id);
    engines = engines.filter((e) => String(e.id) !== String(btn.dataset.id));
    renderEngineMenu(engines);
    renderEngineSelect(engines, dom.settingsDefaultEngine.value);
    renderEngineSettingsList(engines);
});
// 点击快捷键框进入录制
dom.newEngineShortcut?.addEventListener('click', () => {
    if (shortcutRecorder.active) return;
    startRecorderShortcut(dom.newEngineShortcut);
});
// 失焦取消录制 (防止卡在录制状态)
dom.newEngineShortcut?.addEventListener('blur', () => stopRecorderShortcut(true));
// 弹窗关闭时兜底退出录制 (点遮罩/取消按钮关闭弹窗时)
dom.settingsDialog?.addEventListener('close', () => stopRecorderShortcut(true));

// TODO 启动
init();