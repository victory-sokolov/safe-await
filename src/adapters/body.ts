export type ReadableBody = {
    text: () => PromiseLike<string>;
    arrayBuffer: () => PromiseLike<ArrayBuffer>;
};

export async function readBody(
    body: ReadableBody,
    contentType: string | null,
    status: number,
): Promise<unknown> {
    if (status === 204 || status === 205 || status === 304) {
        return undefined;
    }

    const mediaType = contentType?.split(';')[0]?.trim().toLowerCase() ?? '';
    if (mediaType === 'application/json' || mediaType.endsWith('+json')) {
        const text = await body.text();
        return text.length === 0 ? undefined : (JSON.parse(text) as unknown);
    }
    if (
        mediaType.startsWith('text/') ||
        mediaType === 'application/xml' ||
        mediaType.endsWith('+xml') ||
        mediaType === 'application/x-www-form-urlencoded'
    ) {
        return body.text();
    }

    return new globalThis.Blob([await body.arrayBuffer()], { type: contentType ?? '' });
}
