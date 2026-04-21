const BASE_URL = 'https://api.wavespeed.ai/api/v3';
const GENERATE_URL = `${BASE_URL}/google/nano-banana-2/edit`;
const TEXT_TO_IMAGE_URL = `${BASE_URL}/google/nano-banana-2/text-to-image`;
const IMAGE_TO_VIDEO_URL = `${BASE_URL}/bytedance/seedance-2.0-fast/image-to-video`;
const POLL_URL = `${BASE_URL}/predictions`;
const POLL_INTERVAL_MS = 1500;
const TIMEOUT_MS = 120_000;

export interface WavespeedResult {
    imageUrl: string;
    taskId: string;
}

export interface WavespeedVideoResult {
    videoUrl: string;
    taskId: string;
}

export type VideoAspectRatio = '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '21:9';
export type VideoDuration = 5 | 10;

/**
 * Generate an image with WaveSpeed Nano Banana 2 (google/nano-banana-2/edit).
 * Submits the job, then polls until complete.
 */
export async function generateImageWithNanoBanana2(
    piKey: string,
    prompt: string,
    imageUrls: string[] = [],
    aspectRatio: string = '1:1',
): Promise<WavespeedResult> {
    if (!piKey) throw new Error('Pi Key not set — add it in Settings');

    // Submit generation job
    const submitRes = await fetch(GENERATE_URL, {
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

    return pollForImageResult(piKey, taskId);
}

/**
 * Generate an image from a text prompt using WaveSpeed Nano Banana 2 (google/nano-banana-2/text-to-image).
 */
export async function generateTextToImage(
    apiKey: string,
    prompt: string,
    aspectRatio: string = '1:1',
    resolution: string = '1k',
): Promise<WavespeedResult> {
    if (!apiKey) throw new Error('WaveSpeed API key not set — add it in Settings');

    const submitRes = await fetch(TEXT_TO_IMAGE_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            enable_base64_output: false,
            enable_sync_mode: false,
            aspect_ratio: aspectRatio,
            output_format: 'png',
            prompt,
            resolution,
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

    return pollForImageResult(apiKey, taskId);
}

/**
 * Generate a video from an image using WaveSpeed Seedance 2.0 (bytedance/seedance-2.0-fast/image-to-video).
 */
export async function generateImageToVideo(
    apiKey: string,
    imageUrl: string,
    prompt: string = '',
    duration: VideoDuration = 5,
    aspectRatio: VideoAspectRatio = '16:9',
): Promise<WavespeedVideoResult> {
    if (!apiKey) throw new Error('WaveSpeed API key not set — add it in Settings');

    const submitRes = await fetch(IMAGE_TO_VIDEO_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            image: imageUrl,
            prompt,
            duration,
            aspect_ratio: aspectRatio,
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

    const deadline = Date.now() + TIMEOUT_MS;
    while (Date.now() < deadline) {
        await sleep(POLL_INTERVAL_MS);
        const pollRes = await fetch(`${POLL_URL}/${taskId}/result`, {
            headers: { 'Authorization': `Bearer ${apiKey}` },
        });
        if (!pollRes.ok) continue;
        const pollData = await pollRes.json();
        const status: string = pollData?.data?.status;
        const outputs: string[] = pollData?.data?.outputs ?? [];
        if (status === 'succeeded' || status === 'completed') {
            const videoUrl = outputs[0];
            if (!videoUrl) throw new Error('Video generation completed but no output URL');
            return { videoUrl, taskId };
        }
        if (status === 'failed') {
            const reason = pollData?.data?.error ?? 'Video generation failed';
            throw new Error(reason);
        }
    }
    throw new Error('Video generation timed out after 120s');
}

async function pollForImageResult(apiKey: string, taskId: string): Promise<WavespeedResult> {
    const deadline = Date.now() + TIMEOUT_MS;
    while (Date.now() < deadline) {
        await sleep(POLL_INTERVAL_MS);
        const pollRes = await fetch(`${POLL_URL}/${taskId}/result`, {
            headers: { 'Authorization': `Bearer ${apiKey}` },
        });
        if (!pollRes.ok) continue;
        const pollData = await pollRes.json();
        const status: string = pollData?.data?.status;
        const outputs: string[] = pollData?.data?.outputs ?? [];
        if (status === 'succeeded' || status === 'completed') {
            const imageUrl = outputs[0];
            if (!imageUrl) throw new Error('Generation completed but no output URL');
            return { imageUrl, taskId };
        }
        if (status === 'failed') {
            const reason = pollData?.data?.error ?? 'Generation failed';
            throw new Error(reason);
        }
    }
    throw new Error('Image generation timed out after 120s');
}

function sleep(ms: number) {
    return new Promise<void>(resolve => setTimeout(resolve, ms));
}
