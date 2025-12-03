import fs, { read } from 'fs';
import path from 'path';
import { pipeline } from 'stream';
import { promisify } from 'util';

const pipelineAsync = promisify(pipeline);

export async function splitFileToFragments(srcFilePath, fragmentSizeBytes, fragmentsDir ) {

    await fs.promises.mkdir(fragmentsDir, { recursive: true });

    const stats = await fs.promises.stat(srcFilePath);
    const totalSize = stats.size;
    const fragmentFiles = [];

    let readStream = fs.createReadStream(srcFilePath, { highWaterMark: fragmentSizeBytes });
    let idx = 0;

    for await (const fragment of readStream) {
        const fragmentFileName = path.join(fragmentsDir, `chunk_${String(idx).padStart(5, "0")}.buf`);
        await fs.promises.writeFile(fragmentFileName, fragment);
        fragmentFiles.push({ id: idx, path: fragmentFileName, size: fragment.length });
        idx++;
    }

    return {
        totalSize,
        fragmentSize: fragmentSizeBytes,
        fragmentFiles
    };
}