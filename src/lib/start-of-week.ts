export function startOfWeek(d: Date): Date {
	const out = new Date(d);
	const dow = out.getDay();
	out.setDate(out.getDate() - (dow === 0 ? 6 : dow - 1));
	out.setHours(0, 0, 0, 0);
	return out;
}
