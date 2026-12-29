/**
 * Saleor serves product media through its thumbnail endpoint:
 *   https://<api-host>/thumbnail/<base64 global id>/<size>/
 * `ProductMedia.url` defaults to the largest size, so a 1600px original is
 * downloaded and re-encoded by the image optimizer even for a 72px thumbnail.
 *
 * This rewrites only that exact path shape to a smaller size. Any other URL
 * (external host, no size segment, a non-numeric size) is returned unchanged,
 * so callers can pass it unconditionally.
 */
export function saleorThumbnailUrl(url: string, size: number): string {
	const match = /^(https?:\/\/[^/]+\/thumbnail\/[^/]+\/)(\d+)(\/?)$/.exec(url);

	if (!match) {
		return url;
	}

	const [, prefix, currentSize, trailingSlash] = match;

	// Never upscale past what Saleor already returned.
	if (Number(currentSize) <= size) {
		return url;
	}

	return `${prefix}${size}${trailingSlash}`;
}
