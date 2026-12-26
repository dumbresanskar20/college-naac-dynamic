// Prepare image parts for the admin form without changing the user's original files.
(() => {
    const formats = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };

    function detectFormat(bytes) {
        const header = String.fromCharCode(...bytes);
        if (header.startsWith('\xff\xd8\xff')) return 'jpg';
        if (header.startsWith('\x89PNG\r\n\x1a\n')) return 'png';
        if (/^GIF8[79]a/.test(header)) return 'gif';
        if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') return 'webp';
        if (header.slice(4, 12) === 'ftypavif') return 'avif';
        if (header.startsWith('BM')) return 'bmp';
        return null;
    }

    async function exportBitmap(bitmap, file, type) {
        if (bitmap.width * bitmap.height > 24000000) {
            throw new Error(`"${file.name}" is too large to convert in this browser. Please select a smaller image.`);
        }
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext('2d').drawImage(bitmap, 0, 0);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.95));
        if (!blob || blob.type !== type) throw new Error('This browser cannot convert the selected image.');
        const name = file.name.replace(/\.[^.]+$/, '.' + type.slice(6));
        return new File([blob], name, { type, lastModified: file.lastModified });
    }

    async function prepareImage(file) {
        const ext = file.name.split('.').pop().toLowerCase();
        if (!Object.hasOwn(formats, ext)) return file; // Leave document attachments alone.

        const actual = detectFormat(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
        const invalid = new Error(`Can't read "${file.name}" as an image. Open it in an image editor and export it as JPEG or PNG, then select the exported file.`);
        if (!actual) throw invalid;
        const type = formats[actual] || 'image/' + actual;
        const name = file.name.slice(0, file.name.lastIndexOf('.'));
        if (formats[ext] === type && file.type === type) return file;

        // Decode mismatched files before correcting the multipart filename and MIME type.
        const corrected = new File([file], name + '.' + actual, { type, lastModified: file.lastModified });
        let bitmap;
        try {
            bitmap = await createImageBitmap(corrected);
        } catch {
            throw invalid;
        }
        try {
            if (formats[actual]) return corrected;
            // Some downloaded .jpg files are actually AVIF or BMP. Export those as PNG.
            return await exportBitmap(bitmap, corrected, 'image/png');
        } finally {
            bitmap.close();
        }
    }

    window.prepareAdminUploads = async formData => {
        const payload = new FormData();
        for (const [key, value] of formData) {
            if (typeof value === 'string') payload.append(key, value);
            else if (value.name) payload.append(key, await prepareImage(value));
        }
        return payload;
    };

    // Only retry a pre-save validation failure for the banner itself. A timeout
    // or an unrelated save error may mean a department was already created.
    window.retryDepartmentBanner = async (payload, error) => {
        const banner = payload.get('image');
        if (error.status !== 400 || !['image/jpeg', 'image/png'].includes(banner?.type)) return false;
        if (![
            `File content does not match its declared extension (${banner.name}).`,
            `Unsupported file format: ${banner.name}`,
        ].includes(error.message)) return false;

        let bitmap;
        try {
            bitmap = await createImageBitmap(banner);
        } catch {
            throw new Error('The selected department banner could not be decoded. Select a valid JPG, JPEG, PNG, WebP or GIF image.');
        }
        try {
            payload.set('image', await exportBitmap(bitmap, banner, 'image/webp'));
            return true;
        } finally {
            bitmap.close();
        }
    };
})();
