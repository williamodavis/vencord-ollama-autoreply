import { IpcMainInvokeEvent } from "electron";

export interface OllamaChatMessage {
    role: "system" | "user" | "assistant";
    content: string;
}

export interface OllamaChatResponse {
    ok: boolean;
    content?: string;
    error?: string;
}

export interface ImageCaptionResponse {
    ok: boolean;
    description?: string;
    error?: string;
}

// Restrict image fetches to Discord's own CDN/proxy hosts
const ALLOWED_IMAGE_HOSTS = new Set([
    "cdn.discordapp.com",
    "media.discordapp.net",
    "images-ext-1.discordapp.net",
    "images-ext-2.discordapp.net"
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export async function describeImageWithOllama(
    _: IpcMainInvokeEvent,
    baseUrl: string,
    visionModel: string,
    imageUrl: string
): Promise<ImageCaptionResponse> {
    try {
        const parsed = new URL(imageUrl);
        if (parsed.protocol !== "https:" || !ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) {
            return { ok: false, error: `Blocked host: ${parsed.hostname}` };
        }

        const imgRes = await fetch(imageUrl, { signal: AbortSignal.timeout(15_000) });
        if (!imgRes.ok) {
            return { ok: false, error: `Image fetch HTTP ${imgRes.status}` };
        }

        const buf = Buffer.from(await imgRes.arrayBuffer());
        if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) {
            return { ok: false, error: `Invalid image size: ${buf.byteLength}` };
        }

        const endpoint = `${baseUrl.replace(/\/+$/, "")}/api/chat`;
        const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: visionModel,
                stream: false,
                think: false,
                messages: [
                    {
                        role: "user",
                        content: "Describe this image factually in 1-2 short sentences, including any important readable text (such as usernames, warnings, prices, or website names). Do not speculate or give advice.",
                        images: [buf.toString("base64")]
                    }
                ]
            }),
            signal: AbortSignal.timeout(60_000)
        });

        if (!res.ok) {
            const errText = await res.text().catch(() => "");
            return { ok: false, error: `Vision HTTP ${res.status}: ${errText.slice(0, 200)}` };
        }

        const data = await res.json();
        const description: string = (data?.message?.content ?? "").trim();
        if (!description) {
            return { ok: false, error: "Empty vision response" };
        }

        return { ok: true, description };
    } catch (e) {
        return { ok: false, error: String(e) };
    }
}

export async function chatWithOllama(
    _: IpcMainInvokeEvent,
    baseUrl: string,
    model: string,
    messages: OllamaChatMessage[]
): Promise<OllamaChatResponse> {
    const endpoint = `${baseUrl.replace(/\/+$/, "")}/api/chat`;

    try {
        const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model,
                stream: false,
                think: false,
                messages
            }),
            signal: AbortSignal.timeout(90_000)
        });

        if (!res.ok) {
            const errText = await res.text().catch(() => "");
            return { ok: false, error: `HTTP ${res.status}: ${errText.slice(0, 200)}` };
        }

        const data = await res.json();
        const content: string = data?.message?.content ?? "";
        if (!content.trim()) {
            return { ok: false, error: "Empty response from Ollama" };
        }

        return { ok: true, content: content.trim() };
    } catch (e) {
        return { ok: false, error: String(e) };
    }
}
