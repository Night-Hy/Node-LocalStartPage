import { uiApi, searchApi, bookmarksApi, notesApi, systemApi, serverApi } from './api.js';
import { dom } from './dom.js';
import {
    renderClock, renderBackground, renderEngineMenu, renderEngineSelect,
    renderEngineSettingsList, renderBookmarks, renderNote, renderSystem,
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
function tick() {
    renderClock(new Date(), clock);
}
async function loadBookmarks() {
    renderBookmarks(await bookmarksApi.getList());
}
async function loadSystem() {
    renderSystem(await systemApi.getInfo());
}

async function init() {
    try {
        const [ui, sc, notes, sys] = await Promise.all([
            uiApi.get(),
            searchApi.getConfig(),
            notesApi.get(),
            systemApi.getInfo(),
        ]);

        // 背景
        currentBackground = ui.background || {};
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

    tick();
    setInterval(tick, 1000);
    setInterval(loadSystem, 5000);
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

// TIPS 键盘快捷键
document.addEventListener('keydown', (event) => {
    const tag = event.target.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || event.target.isContentEditable;

    // Esc 关闭引擎下拉
    if (event.key === 'Escape') closeEngineMenu();

    // '/' 聚焦搜索框（输入状态下不触发）
    if (event.key === '/' && !typing) {
        event.preventDefault();
        dom.searchInput?.focus();
        return;
    }

    // Ctrl + Backspace 清空当前聚焦的输入框
    if (event.key === 'Backspace' && event.ctrlKey && typing) {
        event.preventDefault();
        event.target.value = '';
        return;
    }

    // Alt + 数字 切换搜索引擎（只用本地状态，不调接口）
    if (event.altKey && /^[0-9]$/.test(event.key) && !typing) {
        const engine = engines[Number(event.key) - 1];
        if (engine) {
            setEngine(engine.id);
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

// TIPS 背景弹窗
let backgroundSnapshot = null;
let backgroundPreviewPath = '';

function getBackgroundSettings() {
    return {
        type: dom.backgroundType?.value || 'local',
        path: backgroundPreviewPath || dom.backgroundPath?.value.trim() || '',
        blur: Number(dom.backgroundBlur?.value || 0),
        brightness: Number(dom.backgroundBrightness?.value || 1),
    };
}
function syncBackgroundPreview() {
    renderBackground(getBackgroundSettings());
    dom.backgroundBlurValue.textContent = `${dom.backgroundBlur.value}px`;
    dom.backgroundBrightnessValue.textContent = `${Math.round(dom.backgroundBrightness.value * 100)}%`;
}
function updateBackgroundPathControl() {
    const isLocal = dom.backgroundType?.value === 'local';
    dom.backgroundPath.readOnly = isLocal;
    dom.backgroundPath.placeholder = isLocal ? '点击选择本地图片' : '例如：https://example.com/background.jpg';
    dom.backgroundPath.title = isLocal ? '点击选择本地图片' : '输入图片链接';
}
dom.bgSettingBtn?.addEventListener('click', () => {
    backgroundSnapshot = getBackgroundSettings();
    updateBackgroundPathControl();
    dom.backgroundDialog?.showModal();
});
dom.backgroundDialog?.addEventListener('click', (event) => {
    if (event.target === dom.backgroundDialog) dom.backgroundDialog.close();
});
dom.closeBackgroundDialog?.addEventListener('click', () => dom.backgroundDialog?.close());
dom.cancelBackgroundDialog?.addEventListener('click', () => {
    if (backgroundSnapshot) renderBackground(backgroundSnapshot);
    dom.backgroundDialog?.close();
});
[dom.backgroundType, dom.backgroundPath, dom.backgroundBlur, dom.backgroundBrightness].forEach((control) => {
    control?.addEventListener('input', syncBackgroundPreview);
    control?.addEventListener('change', syncBackgroundPreview);
});
dom.backgroundPath?.addEventListener('click', () => {
    if (dom.backgroundType?.value === 'local') dom.backgroundFile?.click();
});
dom.backgroundType?.addEventListener('change', () => {
    backgroundPreviewPath = '';
    dom.backgroundPath.value = '';
    updateBackgroundPathControl();
    syncBackgroundPreview();
});
dom.backgroundFile?.addEventListener('change', () => {
    const file = dom.backgroundFile.files?.[0];
    if (!file) return;
    backgroundPreviewPath = URL.createObjectURL(file);
    dom.backgroundPath.value = file.name;
    renderBackground({ ...getBackgroundSettings(), path: backgroundPreviewPath });
    dom.backgroundBlurValue.textContent = `${dom.backgroundBlur.value}px`;
    dom.backgroundBrightnessValue.textContent = `${Math.round(dom.backgroundBrightness.value * 100)}%`;
});
updateBackgroundPathControl();

// 背景应用（保存到后端）
dom.backgroundForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const type = dom.backgroundType.value;
    const file = dom.backgroundFile.files?.[0];
    let path = currentBackground.path || '';

    if (type === 'local' && file) {
        const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
        const res = await uiApi.uploadBackground(file.name, dataUrl);
        path = res.path;
    } else if (type === 'remote') {
        path = dom.backgroundPath.value.trim();
    }

    const settings = {
        type,
        path,
        blur: Number(dom.backgroundBlur.value),
        brightness: Number(dom.backgroundBrightness.value),
    };
    currentBackground = settings;
    await uiApi.update({ background: settings });
    renderBackground(settings);
    dom.backgroundFile.value = '';
    backgroundPreviewPath = '';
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

    tick();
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

// TODO 启动
init();