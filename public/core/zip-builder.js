/**
 * Zero-dependency PKZIP archive builder (STORE method + CRC32 + UTF-8 filename flag).
 * Produces standard .zip packages compatible with Overleaf, Windows Explorer, macOS, and Linux unzip.
 */
(function (root) {
    'use strict';

    const CRC32_TABLE = (function () {
        const table = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let k = 0; k < 8; k++) {
                c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            }
            table[i] = c >>> 0;
        }
        return table;
    })();

    function crc32(bytes) {
        let c = 0xffffffff;
        for (let i = 0; i < bytes.length; i++) {
            c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
        }
        return (c ^ 0xffffffff) >>> 0;
    }

    function getDosDateTime(date) {
        const d = date || new Date();
        const year = Math.max(1980, Math.min(2107, d.getFullYear()));
        const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
        const dosDate = ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
        return { dosTime: dosTime, dosDate: dosDate };
    }

    function sanitizeZipPath(rawPath) {
        return String(rawPath || '')
            .replace(/\\/g, '/')
            .replace(/^\/+/, '')
            .replace(/\/+/g, '/')
            .replace(/\.\.\//g, '');
    }

    function decodeBase64DataUrl(dataUrl) {
        if (!dataUrl || typeof dataUrl !== 'string') return null;
        const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=\s]+)$/i);
        if (!match) return null;
        try {
            const ext = match[1].toLowerCase() === 'png' ? 'png' : 'jpg';
            const cleanB64 = match[2].replace(/\s+/g, '');
            const binary = typeof atob === 'function'
                ? atob(cleanB64)
                : Buffer.from(cleanB64, 'base64').toString('binary');
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            return bytes.length > 0 ? { bytes: bytes, ext: ext } : null;
        } catch (_err) {
            return null;
        }
    }

    function buildZipArchive(entries) {
        const encoder = new TextEncoder();
        const dt = getDosDateTime();
        const prepared = [];
        let localTotalSize = 0;
        let centralTotalSize = 0;
        const seenPaths = new Set();

        for (let i = 0; i < (entries || []).length; i++) {
            const entry = entries[i];
            if (!entry) continue;
            const normalizedPath = sanitizeZipPath(entry.path);
            if (!normalizedPath || seenPaths.has(normalizedPath)) continue;
            seenPaths.add(normalizedPath);
            const nameBytes = encoder.encode(normalizedPath);
            const dataBytes = typeof entry.content === 'string'
                ? encoder.encode(entry.content)
                : entry.content;
            const crc = crc32(dataBytes);
            prepared.push({
                nameBytes: nameBytes,
                dataBytes: dataBytes,
                crc: crc,
                offset: localTotalSize
            });
            localTotalSize += 30 + nameBytes.length + dataBytes.length;
            centralTotalSize += 46 + nameBytes.length;
        }

        const totalSize = localTotalSize + centralTotalSize + 22;
        const buffer = new ArrayBuffer(totalSize);
        const out = new Uint8Array(buffer);
        const view = new DataView(buffer);
        let ptr = 0;

        for (let i = 0; i < prepared.length; i++) {
            const item = prepared[i];
            view.setUint32(ptr, 0x04034b50, true);
            view.setUint16(ptr + 4, 20, true);
            view.setUint16(ptr + 6, 0x0800, true);
            view.setUint16(ptr + 8, 0, true);
            view.setUint16(ptr + 10, dt.dosTime, true);
            view.setUint16(ptr + 12, dt.dosDate, true);
            view.setUint32(ptr + 14, item.crc, true);
            view.setUint32(ptr + 18, item.dataBytes.length, true);
            view.setUint32(ptr + 22, item.dataBytes.length, true);
            view.setUint16(ptr + 26, item.nameBytes.length, true);
            view.setUint16(ptr + 28, 0, true);
            ptr += 30;
            out.set(item.nameBytes, ptr);
            ptr += item.nameBytes.length;
            out.set(item.dataBytes, ptr);
            ptr += item.dataBytes.length;
        }

        const centralDirOffset = ptr;
        for (let i = 0; i < prepared.length; i++) {
            const item = prepared[i];
            view.setUint32(ptr, 0x02014b50, true);
            view.setUint16(ptr + 4, 20, true);
            view.setUint16(ptr + 6, 20, true);
            view.setUint16(ptr + 8, 0x0800, true);
            view.setUint16(ptr + 10, 0, true);
            view.setUint16(ptr + 12, dt.dosTime, true);
            view.setUint16(ptr + 14, dt.dosDate, true);
            view.setUint32(ptr + 16, item.crc, true);
            view.setUint32(ptr + 20, item.dataBytes.length, true);
            view.setUint32(ptr + 24, item.dataBytes.length, true);
            view.setUint16(ptr + 28, item.nameBytes.length, true);
            view.setUint16(ptr + 30, 0, true);
            view.setUint16(ptr + 32, 0, true);
            view.setUint16(ptr + 34, 0, true);
            view.setUint16(ptr + 36, 0, true);
            view.setUint32(ptr + 38, 0, true);
            view.setUint32(ptr + 42, item.offset, true);
            ptr += 46;
            out.set(item.nameBytes, ptr);
            ptr += item.nameBytes.length;
        }

        view.setUint32(ptr, 0x06054b50, true);
        view.setUint16(ptr + 4, 0, true);
        view.setUint16(ptr + 6, 0, true);
        view.setUint16(ptr + 8, prepared.length, true);
        view.setUint16(ptr + 10, prepared.length, true);
        view.setUint32(ptr + 12, centralTotalSize, true);
        view.setUint32(ptr + 16, centralDirOffset, true);
        view.setUint16(ptr + 20, 0, true);

        return out;
    }

    const api = {
        crc32: crc32,
        sanitizeZipPath: sanitizeZipPath,
        decodeBase64DataUrl: decodeBase64DataUrl,
        buildZipArchive: buildZipArchive
    };

    if (root) root.ZipBuilder = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
