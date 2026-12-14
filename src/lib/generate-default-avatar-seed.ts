export function generateDefaultAvatarSeed(identifier: string) {
	return `thumb-${identifier.slice(0, 8)}`;
}
