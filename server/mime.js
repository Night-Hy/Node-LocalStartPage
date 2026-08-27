'use strict';

/**
 * 文件扩展名到 Content-Type 的映射表 (只读，已通过 `Object.freeze` 冻结)
 * 
 * - 键: 小写扩展名(含点号)
 * - 值: 对应的 MIME 类型字符串，部分包含 `charset` 参数
 * - 主要分类: 网页与文本、图片、音频、视频、字体、文档与压缩包、可执行文件等
 * 
 * @type {Readonly<Object<string, string>>}
 * @const
 * 
 * @example
 * MIME_TYPES['.png'];
 * // => 'image/png'
 * 
 * @example
 * MIME_TYPES['.html'];
 * // => 'text/html; charset=utf-8'
 */
const MIME_TYPES = Object.freeze({
    //* 网页与文本
    '.html': 'text/html; charset=utf-8',
    '.htm': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jsonld': 'application/ld+json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.csv': 'text/csv; charset=utf-8',
    '.yaml': 'text/yaml; charset=utf-8',
    '.yml': 'text/yaml; charset=utf-8',
    '.wasm': 'application/wasm',

    //* 图片
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.bmp': 'image/bmp',
    '.svg': 'image/svg+xml; charset=utf-8',
    '.ico': 'image/x-icon',
    '.tif': 'image/tiff',
    '.tiff': 'image/tiff',

    //* 音频
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.oga': 'audio/ogg',
    '.opus': 'audio/opus',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.flac': 'audio/flac',
    '.mid': 'audio/midi',
    '.midi': 'audio/midi',

    //* 视频
    '.mp4': 'video/mp4',
    '.m4v': 'video/x-m4v',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.avi': 'video/x-msvideo',
    '.mkv': 'video/x-matroska',
    '.ogv': 'video/ogg',
    '.wmv': 'video/x-ms-wmv',
    '.flv': 'video/x-flv',

    //* 字体
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
    '.eot': 'application/vnd.ms-fontobject',

    //* 文档与压缩包
    '.pdf': 'application/pdf',
    '.zip': 'application/zip',
    '.gz': 'application/gzip',
    '.tar': 'application/x-tar',
    '.7z': 'application/x-7z-compressed',
    '.rar': 'application/vnd.rar',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.apk': 'application/vnd.android.package-archive',
    '.exe': 'application/x-msdownload',
    '.bin': 'application/octet-stream',
});

/**
 * 从文件路径中提取小写扩展名 (含 .)
 * 
 * - 兼容 Unix `/` 和 Windows `\` 路径分隔符
 * - 无扩展名时返回空字符串
 * - 点号位于文件开头时 (如 `.gitignore`) 视为无扩展名
 * - 文件名以点号结尾时 (如 `foo.`) 会返回 '.'
 * 
 * @param {string} filePath - 文件路径或文件名
 * @returns {string} 小写扩展名 (含 .); 无扩展名时返回空字符串
 * 
 * @example
 * getExtension('C:\\Users\\me\\photo.JPG);
 * // => '.jpg'
 * 
 * @example
 * getExtension('/var/www/index.html');
 * // => '.html'
 * 
 * @example
 * getExtension('README');
 * // => ''
 */
export function getExtension(filePath) {
    const base = String(filePath).split(/[\\/]/).pop() || '';
    const dot = base.lastIndexOf('.');
    return dot > 0 ? base.slice(dot).toLowerCase() : '';
}

/**
 * 根据文件路径 (或形如 '.png' 的裸扩展名) 获取 Content-Type
 * 
 * - 若传入的是以点开头不包含路径分隔符的字符串，则视为裸扩展名直接查表
 * - 否则视为文件路径，提取扩展名后查表
 * - 映射表中找不到时返回默认值 `application/octet-stream`
 * 
 * @param {string} filePath - 文件路径、文件名或裸扩展名 (如 '.png')
 * @returns {string} 对应的 Content-Type 字符串; 未匹配时返回 `application/octet-stream`
 * 
 * @example
 * getMimeType('C:\\User\\me\\photo.JPG');
 * // => 'image/jpeg'
 * 
 * @example
 * getMimeType('.png');
 * // => 'image/png'
 * 
 * @example
 * getMimeType('unknown.xyz');
 * // => 'application/octet-stream'
 */
export function getMimeType(filePath) {
    const input = String(filePath);
    const ext = /^\./.test(input) && !input.includes('/') && !input.includes('\\') ? input.toLowerCase() : getExtension(input);
    return MIME_TYPES[ext] || 'application/octet-stream';
}