export interface PacePoint {
	date: string; // ISO or display — parsed with Date
	value: number;
}

/**
 * Least-squares slope over the last N points, expressed as units/week.
 * Returns null when there's not enough data or the slope is flat.
 */
export function computePace(
	points: PacePoint[],
	lookbackWeeks = 4,
): number | null {
	const recent = points.slice(-lookbackWeeks * 2); // 2 pts/week heuristic
	if (recent.length < 2) return null;

	const xs = recent.map((p, i) => i);
	const ys = recent.map((p) => p.value);
	const n = xs.length;
	const meanX = xs.reduce((a, b) => a + b, 0) / n;
	const meanY = ys.reduce((a, b) => a + b, 0) / n;

	let num = 0;
	let den = 0;
	for (let i = 0; i < n; i++) {
		num += (xs[i] - meanX) * (ys[i] - meanY);
		den += (xs[i] - meanX) ** 2;
	}
	if (den === 0) return null;

	const slope = num / den; // units per sample
	const samplesPerWeek = recent.length / lookbackWeeks;
	return slope * samplesPerWeek;
}

export function etaWeeks(
	current: number,
	target: number,
	pacePerWeek: number | null,
): number | null {
	if (pacePerWeek == null || pacePerWeek === 0) return null;
	const remaining = target - current;
	if (Math.sign(remaining) !== Math.sign(pacePerWeek)) return null; // moving away
	const weeks = Math.abs(remaining / pacePerWeek);
	return weeks > 0 ? Math.round(weeks) : 0;
}
