// 公共请求封装 -- 所有 xxx-api.js 的唯一 fetch 出口
const BASE = '/api';

async function request(method, path, body) {
    const options = { method, headers: {} };
    if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    const res = await fetch(BASE + path, options);
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`${res.status} ${text.trim() || res.statusText}`);
    }
    return res.json();
}

export const http = {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    del: (path) => request('DELETE', path),
};

// * 书签
export const bookmarksApi = {
    getList: () => http.get('/bookmarks'),
    add: (name, url) => http.post('/bookmarks', { name, url }),
    remove: (id) => http.del(`/bookmarks/${id}`),
};

// * 便签
export const notesApi = {
    get: () => http.get('/notes'),
    save: (content) => http.put('/notes', { content }),
};

// * 搜索
export const searchApi = {
    getConfig: () => http.get('/search'),
    updateConfig: (patch) => http.put('/search', patch),
    addEngine: (engine) => http.post('/search/engines', engine),
    removeEngine: (id) => http.del(`/search/engines/${id}`),
};

// * 页面 UI
export const uiApi = {
    get: () => http.get('/ui'),
    update: (patch) => http.put('/ui', patch),
    listBackground: () => http.get('/background'),
    // filename 文件名; data: FileReader 读出的 data URL (后端自动去前缀)
    uploadBackground: (filename, data) => http.post('/upload/background', { filename, data }),
};

// * 服务器配置
export const serverApi = {
    get: () => http.get('/server'),
    update: (patch) => http.put('/server', patch),
};

// * 系统信息
export const systemApi = {
    getInfo: () => http.get('/system'),
};