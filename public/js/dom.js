/**
 * 统一 DOM 引用 —— 启动时一次性获取所有元素，之后直接 dom.xxx 使用
 * 依赖：元素 id/class 与 index.html 保持一致（含新增的 bookmarkName/bookmarkUrl）
 */
export const dom = {
    // * 时钟/日期
    clock: document.querySelector('#clock'),
    date: document.querySelector('#date'),
    bg: document.querySelector('.bg'),

    // * 搜索引擎
    engineBtn: document.querySelector('#engineBtn'),
    engineMenu: document.querySelector('#engineMenu'),
    engineTitle: document.querySelector('#engineTitle'),

    // * 搜索
    searchInput: document.querySelector('#searchInput'),
    searchBtn: document.querySelector('#searchBtn'),

    // * 书签
    bookmarkList: document.querySelector('#bookmarkList'),
    addBookmark: document.querySelector('#addBookmark'),
    bookmarkDialog: document.querySelector('#bookmarkDialog'),
    closeBookmarkDialog: document.querySelector('#closeBookmarkDialog'),
    cancelBookmarkDialog: document.querySelector('#cancelBookmarkDialog'),
    bookmarkForm: document.querySelector('#bookmarkForm'),
    bookmarkName: document.querySelector('#bookmarkName'),
    bookmarkUrl: document.querySelector('#bookmarkUrl'),

    // * 背景弹窗
    bgSettingBtn: document.querySelector('#bgSettingBtn'),
    backgroundDialog: document.querySelector('#backgroundDialog'),
    closeBackgroundDialog: document.querySelector('#closeBackgroundDialog'),
    cancelBackgroundDialog: document.querySelector('#cancelBackgroundDialog'),
    backgroundForm: document.querySelector('#backgroundForm'),
    bgTabs: [...document.querySelectorAll('.bg-tab')],
    bgLocalView: document.querySelector('.bg-local-view'),
    bgRemoteView: document.querySelector('.bg-remote-view'),
    bgThumbList: document.querySelector('#bgThumbList'),
    bgThumbEmpty: document.querySelector('#bgThumbEmpty'),
    bgUploadBtn: document.querySelector('#bgUploadBtn'),
    backgroundFile: document.querySelector('#backgroundFile'),
    backgroundUrl: document.querySelector('#backgroundUrl'),
    backgroundBlur: document.querySelector('#backgroundBlur'),
    backgroundBrightness: document.querySelector('#backgroundBrightness'),
    backgroundBlurValue: document.querySelector('#backgroundBlurValue'),
    backgroundBrightnessValue: document.querySelector('#backgroundBrightnessValue'),

    // * 设置弹窗
    appSettingBtn: document.querySelector('#appSettingBtn'),
    settingsDialog: document.querySelector('#settingsDialog'),
    closeSettingsDialog: document.querySelector('#closeSettingsDialog'),
    cancelSettingsDialog: document.querySelector('#cancelSettingsDialog'),
    settingsForm: document.querySelector('#settingsForm'),
    settingsHost: document.querySelector('#settingsHost'),
    settingsPort: document.querySelector('#settingsPort'),
    settingsDefaultEngine: document.querySelector('#settingsDefaultEngine'),
    settingsNewTab: document.querySelector('#settingsNewTab'),
    settingsShowSeconds: document.querySelector('#settingsShowSeconds'),
    settingsShowDate: document.querySelector('#settingsShowDate'),
    clockFormatRadios: [...document.querySelectorAll('input[name="clockFormat"]')],
    engineSettingsList: document.querySelector('.engine-settings-list'),
    showEngineEditor: document.querySelector('#showEngineEditor'),
    engineEditor: document.querySelector('#engineEditor'),
    cancelEngineEditor: document.querySelector('#cancelEngineEditor'),
    saveEngineEditor: document.querySelector('#saveEngineEditor'),
    newEngineTitle: document.querySelector('#newEngineTitle'),
    newEngineUrl: document.querySelector('#newEngineUrl'),
    newEngineShortcut: document.querySelector('#newEngineShortcut'),

    // * 系统信息
    sysProcess: document.querySelector('#sysProcess'),
    sysMemory: document.querySelector('#sysMemory'),
    barMemory: document.querySelector('#barMemory'),
    sysCpu: document.querySelector('#sysCpu'),
    barCpu: document.querySelector('#barCpu'),
    sysNetwork: document.querySelector('#sysNetwork'),
    barNetwork: document.querySelector('#barNetwork'),

    // * 便签
    noteInput: document.querySelector('#noteInput'),
    noteHint: document.querySelector('#noteHint'),
};