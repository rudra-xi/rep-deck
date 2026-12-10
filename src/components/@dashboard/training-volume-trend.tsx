"use client";

import {
	ArrowDownIcon,
	ArrowUpIcon,
	ChartBarIcon,
	MinusIcon,
} from "@phosphor-icons/react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	ReferenceLine,
	XAxis,
	YAxis,
} from "recharts";
import type { WeeklyVolumeResult } from "@/actions/dashboard";
import { CardsHeader, useUnits } from "@/common";
import { Card, CardContent } from "@/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";

interface TrainingVolumeTrendProps {
	data?: WeeklyVolumeResult;
	loading?: boolean;
}

export function TrainingVolumeTrend({
	data,
	loading = false,
}: TrainingVolumeTrendProps) {
	const { weightUnit, fmtWeight } = useUnits();

	const weeks = data?.weeks ?? [];
	const planned = data?.plannedSessionsPerWeek ?? 0;
	const thisWeek = weeks[weeks.length - 1];
	const lastWeek = weeks[weeks.length - 2];

	const totalVolume = weeks.reduce((sum, w) => sum + w.volumeKg, 0);
	const avgVolume = weeks.length > 0 ? totalVolume / weeks.length : 0;

	// Trend vs last week
	const trend =
		thisWeek && lastWeek ? thisWeek.volumeKg - lastWeek.volumeKg : 0;
	const trendDirection = trend > 0 ? "up" : trend < 0 ? "down" : "flat";

	if (loading || !data) {
		return (
			<Card size="sm" className="fcard-flat w-full">
				<CardContent className="p-4">
					<div className="h-32 animate-pulse bg-muted/30" />
				</CardContent>
			</Card>
		);
	}

	if (weeks.every((w) => w.volumeKg === 0)) {
		return (
			<Card size="sm" className="fcard-flat w-full">
				<CardsHeader
					icon={ChartBarIcon}
					title="Weekly Volume"
					trailing={
						<span className="ftext-2xs fmuted">Last 8 weeks</span>
					}
				/>
				<CardContent className="p-4 pt-1">
					<p className="text-xs fmuted italic">
						No volume logged yet — finish a workout to see weekly
						tonnage.
					</p>
				</CardContent>
			</Card>
		);
	}

	const chartData = weeks.map((w, i) => ({
		...w,
		volumeDisplay: Math.round(fmtWeight(w.volumeKg)),
		isCurrentWeek: i === weeks.length - 1,
	}));

	const chartConfig: ChartConfig = {
		volumeDisplay: {
			label: `Volume`,
			color: "var(--chart-5)",
		},
	};

	const TrendIcon =
		trendDirection === "up"
			? ArrowUpIcon
			: trendDirection === "down"
				? ArrowDownIcon
				: MinusIcon;

	const trendClass =
		trendDirection === "up"
			? "text-primary"
			: trendDirection === "down"
				? "text-destructive"
				: "fmuted";

	return (
		<Card size="sm" className="fcard-flat w-full card-ease">
			<CardsHeader
				icon={ChartBarIcon}
				title="Weekly Volume"
				trailing={
					<span className="ftext-2xs fmuted">
						{thisWeek
							? `${thisWeek.sessions}/${planned} sessions this week`
							: "Last 8 weeks"}
					</span>
				}
			/>
			<CardContent className="p-4 pt-1 fcol3">
				{/* Key stat row — the "first glance" answer */}
				<div className="fwrap fcb gap-3">
					<div className="fcol1">
						<span className="ftext-2xs fupper fmuted">
							Avg / week
						</span>
						<span className="text-lg font-bold text-foreground tabular-nums">
							{Math.round(fmtWeight(avgVolume)).toLocaleString()}
							<span className="text-xs fmuted font-normal ml-1">
								{weightUnit}
							</span>
						</span>
					</div>
					<div className="fcol1 items-end">
						<span className="ftext-2xs fupper fmuted">
							vs last week
						</span>
						<span
							className={`text-sm font-semibold tabular-nums fcy gap-0.5 ${trendClass}`}
						>
							<TrendIcon className="size-3" weight="bold" />
							{trend !== 0 && (
								<span>
									{Math.round(
										fmtWeight(Math.abs(trend)),
									).toLocaleString()}
								</span>
							)}
							{trend === 0 && <span>—</span>}
						</span>
					</div>
				</div>

				{/* Chart — same data, but with baseline + current-week highlight */}
				<ChartContainer config={chartConfig} className="h-20 w-full">
					<BarChart
						data={chartData}
						margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
					>
						<CartesianGrid
							vertical={false}
							strokeDasharray="3 3"
							opacity={0.2}
						/>
						<XAxis
							dataKey="weekLabel"
							tickLine={false}
							axisLine={false}
							tickMargin={4}
							fontSize={9}
							interval={0}
							tick={(props) => {
								const { x, y, payload } = props as {
									x?: number;
									y?: number;
									payload?: {
										value: string;
										isCurrentWeek: boolean;
									};
								};
								const isCurrent =
									payload?.isCurrentWeek ?? false;
								return (
									<text
										x={x}
										y={y}
										dy={8}
										textAnchor="middle"
										className={
											isCurrent
												? "fill-foreground font-semibold"
												: "fill-muted-foreground"
										}
										fontSize={9}
									>
										{payload?.value}
									</text>
								);
							}}
						/>
						<YAxis hide domain={[0, "auto"]} />
						<ReferenceLine
							y={Math.round(fmtWeight(avgVolume))}
							stroke="var(--muted-foreground)"
							strokeDasharray="4 4"
							strokeOpacity={0.4}
						/>
						<ChartTooltip
							cursor={{ fill: "var(--muted)", opacity: 0.15 }}
							content={
								<ChartTooltipContent
									indicator="line"
									formatter={(value, _name, item) => {
										const point = item.payload as {
											sessions: number;
										};
										return [
											`${Number(value).toLocaleString()} ${weightUnit}`,
											`${point.sessions} session${point.sessions === 1 ? "" : "s"}`,
										];
									}}
								/>
							}
						/>
						<Bar
							dataKey="volumeDisplay"
							fill="var(--color-volumeDisplay)"
							radius={[2, 2, 0, 0]}
							maxBarSize={20}
							fillOpacity={0.7}
						/>
					</BarChart>
				</ChartContainer>

				{/* Footer hint */}
				<p className="ftext-2xs fmuted italic">
					Bars show total {weightUnit}·reps lifted per week · dashed
					line is 8-week avg
				</p>
			</CardContent>
		</Card>
	);
}
