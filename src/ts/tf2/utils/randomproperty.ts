// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function randomProperty(obj: Record<string, any/*TODO: fix type*/>): string {
	const keys = Object.keys(obj);
	// eslint-disable-next-line @typescript-eslint/no-unsafe-return
	return obj[keys[keys.length * Math.random() << 0]!];
}
