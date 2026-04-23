const EDIT_URL = 'https://api.wavespeed.ai/api/v3/google/nano-banana-2/edit';
const TEXT_TO_IMAGE_URL = 'https://api.wavespeed.ai/api/v3/google/nano-banana-2/text-to-image';
// WaveSpeed appends -fast as variant suffix for Seedance fast
const I2V_URL = 'https://api.wavespeed.ai/api/v3/bytedance/seedance-2.0-fast/image-to-video-fast';
const POLL_URL = 'https://api.wavespeed.ai/api/v3/predictions';
const POLL_INTERVAL_MS = 1500;
const TIMEOUT_MS = 180_000; // 3 min for video

export interface WavespeedResult {
    imageUrl: string;
    taskId: string;
}

export interface VideoResult {
    videoUrl: string;
    taskId: string;
}

async function pollUntilDone(piKey: string, taskId: string): Promise<string[]> {
    const deadline = Date.now() + TIMEOUT_MS;
    while (Date.now() < deadline) {
        await sleep(POLL_INTERVAL_MS);
        const pollRes = await fetch(`${POLL_URL}/${taskId}/result`, {
            headers: { 'Authorization': `Bearer ${piKey}` },
        });
        if (!pollRes.ok) continue;
        const pollData = await pollRes.json();
        const status: string = pollData?.data?.status;
        const outputs: string[] = pollData?.data?.outputs ?? [];
        if (status === 'succeeded' || status === 'completed') return outputs;
        if (status === 'failed') throw new Error(pollData?.data?.error ?? 'Generation failed');
    }
    throw new Error('Generation timed out');
}

async function submitJob(piKey: string, url: string, body: Record<string, unknown>): Promise<string> {
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${piKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!res.ok) {
        let msg = `WaveSpeed error ${res.status}`;
        try {
            const b = await res.json();
            if (b?.message) msg = b.message;
            else if (b?.error) msg = b.error;
        } catch { /* ignore */ }
        throw new Error(msg);
    }
    const data = await res.json();
    const taskId: string = data?.data?.id;
    if (!taskId) throw new Error('No task ID returned from WaveSpeed');
    return taskId;
}

/**
 * Image-to-image editing via Nano Banana 2 (google/nano-banana-2/edit).
 */
export async function generateImageWithNanoBanana2(
    piKey: string,
    prompt: string,
    imageUrls: string[] = [],
    aspectRatio: string = '1:1',
): Promise<WavespeedResult> {
    if (!piKey) throw new Error('Pi Key not set — add it in Settings');
    const taskId = await submitJob(piKey, EDIT_URL, {
        enable_base64_output: false,
        enable_image_search: false,
        enable_sync_mode: false,
        enable_web_search: false,
        aspect_ratio: aspectRatio,
        images: imageUrls,
        output_format: 'png',
        prompt,
        resolution: '0.5k',
    });
    const outputs = await pollUntilDone(piKey, taskId);
    if (!outputs[0]) throw new Error('Generation completed but no output URL');
    return { imageUrl: outputs[0], taskId };
}

/**
 * Text-to-image via Nano Banana 2 (google/nano-banana-2/text-to-image).
 */
export async function generateImageFromText(
    piKey: string,
    prompt: string,
    aspectRatio: string = '16:9',
    resolution: '1K' | '2K' | '4K' = '1K',
): Promise<WavespeedResult> {
    if (!piKey) throw new Error('Pi Key not set — add it in Settings');
    const taskId = await submitJob(piKey, TEXT_TO_IMAGE_URL, {
        enable_base64_output: false,
        enable_sync_mode: false,
        aspect_ratio: aspectRatio,
        output_format: 'png',
        prompt,
        resolution,
    });
    const outputs = await pollUntilDone(piKey, taskId);
    if (!outputs[0]) throw new Error('Generation completed but no output URL');
    return { imageUrl: outputs[0], taskId };
}

/**
 * Image-to-video via Seedance 2.0 Fast.
 * WaveSpeed param: image_url (hosted URL or base64 data URI).
 */
export async function generateVideoWithSeedance(
    piKey: string,
    prompt: string,
    imageData: string,
    duration: 5 | 10 | 15 = 5,
    resolution: '720p' | '1080p' = '720p',
    generateAudio: boolean = false,
    endImageData?: string,
): Promise<VideoResult> {
    if (!piKey) throw new Error('Pi Key not set — add it in Settings');
    const body: Record<string, unknown> = {
        prompt,
        image_url: imageData,
        duration,
        resolution,
        generate_audio: generateAudio,
        enable_sync_mode: false,
    };
    if (endImageData) body.end_image_url = endImageData;
    const taskId = await submitJob(piKey, I2V_URL, body);
    const outputs = await pollUntilDone(piKey, taskId);
    if (!outputs[0]) throw new Error('Video generation completed but no output URL');
    return { videoUrl: outputs[0], taskId };
}

function sleep(ms: number) {
    return new Promise<void>(resolve => setTimeout(resolve, ms));
}
