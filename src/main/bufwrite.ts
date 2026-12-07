import fs from 'node:fs';

const FLUSH_AT = 4 * 1024 * 1024;

export function bufWriter(fd: number) {
    let parts: Buffer[] = [];
    let size = 0;
    const flush = () => {
        if (!size)
            return;
        const all = parts.length === 1 ? parts[0] : Buffer.concat(parts, size);
        parts = [];
        size = 0;
        let off = 0;
        while (off < all.length)
            off += fs.writeSync(fd, all, off, all.length - off);
    };
    return {
        write(chunk: Buffer) {
            parts.push(chunk);
            size += chunk.length;
            if (size >= FLUSH_AT)
                flush();
        },
        flush,
    };
}
