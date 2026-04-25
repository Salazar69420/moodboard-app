const BASE_URL = 'https://api.wavespeed.ai/api/v3';
const POLL_URL = `${BASE_URL}/predictions`;
const IMAGE_POLL_INTERVAL_MS = 2_000;
const VIDEO_POLL_INTERVAL_MS = 5_000;
const TIMEOUT_MS = 120_000;
const VIDEO_TIMEOUT_MS = 300_000;

export interface WavespeedResult {
    imageUrl: string;
    taskId: string;
}

export interface WavespeedVideoResult {
    videoUrl: string;
    taskId: string;
}

/**
 * Generate an image with WaveSpeed Nano Banana 2 (google/nano-banana-2/edit).
 * Requires a reference image. Submits the job, then polls until complete.
 */
export async function generateImageWithNanoBanana2(
    piKey: string,
    prompt: string,
    imageUrls: string[] = [],
    aspectRatio: string = '1:1',
): Promise<WavespeedResult> {
    if (!piKey) throw new Error('Pi Key not set — add it in Settings');

    const submitRes = await fetch(`${BASE_URL}/google/nano-banana-2/edit`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${piKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            enable_base64_output: false,
            enable_image_search: false,
            enable_sync_mode: false,
            enable_web_search: false,
            aspect_ratio: aspectRatio,
            images: imageUrls,
            output_format: 'png',
            prompt,
            resolution: '0.5k',
        }),
    });

    if (!submitRes.ok) {
        let msg = `WaveSpeed error ${submitRes.status}`;
        try {
            const body = await submitRes.json();
            if (body?.message) msg = body.message;
            else if (body?.error) msg = body.error;
        } catch { /* ignore */ }
        throw new Error(msg);
    }

    const submitData = await submitRes.json();
    const taskId: string = submitData?.data?.id;
    if (!taskId) throw new Error('No task ID returned from WaveSpeed');

    return pollUntilComplete(piKey, taskId, TIMEOUT_MS, 'image') as Promise<WavespeedResult>;
}

/**
 * Generate an image from text only — no reference image needed.
 * Uses google/nano-banana-2/text-to-image.
 */
export async function generateImageWithNanoBanana2TextToImage(
    piKey: string,
    prompt: string,
    aspectRatio: string = '1:1',
): Promise<WavespeedResult> {
    if (!piKey) throw new Error('Pi Key not set — add it in Settings');

    const submitRes = await fetch(`${BASE_URL}/google/nano-banana-2/text-to-image`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${piKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            enable_base64_output: false,
            enable_sync_mode: false,
            aspect_ratio: aspectRatio,
            output_format: 'png',
            prompt,
            resolution: '1k',
        }),
    });

    if (!submitRes.ok) {
        let msg = `WaveSpeed error ${submitRes.status}`;
        try {
            const body = await submitRes.json();
            if (body?.message) msg = body.message;
            else if (body?.error) msg = body.error;
        } catch { /* ignore */ }
        throw new Error(msg);
    }

    const submitData = await submitRes.json();
    const taskId: string = submitData?.data?.id;
    if (!taskId) throw new Error('No task ID returned from WaveSpeed');

    return pollUntilComplete(piKey, taskId, TIMEOUT_MS, 'image') as Promise<WavespeedResult>;
}

/**
 * Generate a video from an image using Seedance 2.0 Fast (bytedance/seedance-2.0-fast/image-to-video-fast).
 * imageDataUrl should be a base64 data URL (data:image/...;base64,...) or a remote URL.
 */
export async function generateVideoWithSeedance(
    piKey: string,
    imageDataUrl: string,
    prompt: string,
    duration: 5 | 10 | 15 = 5,
    resolution: '720p' | '1080p' = '720p',
): Promise<WavespeedVideoResult> {
    if (!piKey) throw new Error('Pi Key not set — add it in Settings');

    const submitRes = await fetch(`${BASE_URL}/bytedance/seedance-2.0-fast/image-to-video-fast`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${piKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            image: imageDataUrl,
            prompt,
            duration,
            resolution,
            enable_sync_mode: false,
        }),
    });

    if (!submitRes.ok) {
        let msg = `WaveSpeed error ${submitRes.status}`;
        try {
            const body = await submitRes.json();
            if (body?.message) msg = body.message;
            else if (body?.error) msg = body.error;
        } catch { /* ignore */ }
        throw new Error(msg);
    }

    const submitData = await submitRes.json();
    const taskId: string = submitData?.data?.id;
    if (!taskId) throw new Error('No task ID returned from WaveSpeed');

    return pollUntilComplete(piKey, taskId, VIDEO_TIMEOUT_MS, 'video') as Promise<WavespeedVideoResult>;
}

async function pollUntilComplete(
    piKey: string,
    taskId: string,
    timeoutMs: number,
    outputType: 'image' | 'video',
): Promise<WavespeedResult | WavespeedVideoResult> {
    const pollInterval = outputType === 'video' ? VIDEO_POLL_INTERVAL_MS : IMAGE_POLL_INTERVAL_MS;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        await sleep(pollInterval);

        const pollRes = await fetch(`${POLL_URL}/${taskId}/result`, {
            headers: { 'Authorization': `Bearer ${piKey}` },
        });

        if (!pollRes.ok) continue;

        const pollData = await pollRes.json();
        const status: string = pollData?.data?.status;
        const outputs: string[] = pollData?.data?.outputs ?? [];

        if (status === 'succeeded' || status === 'completed') {
            const url = outputs[0];
            if (!url) throw new Error('Generation completed but no output URL');
            if (outputType === 'video') return { videoUrl: url, taskId };
            return { imageUrl: url, taskId };
        }

        if (status === 'failed') {
            const reason = pollData?.data?.error ?? 'Generation failed';
            throw new Error(reason);
        }
    }

    throw new Error(`Generation timed out after ${timeoutMs / 1000}s`);
}

function sleep(ms: number) {
    return new Promise<void>(resolve => setTimeout(resolve, ms));
}
