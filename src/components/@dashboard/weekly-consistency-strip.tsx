"use client";

import { CheckIcon, MinusIcon, XIcon } from "@phosphor-icons/react";
import type {
	ConsistencyStatus,
	WeeklyConsistencyResult,
} from "@/actions/dashboard";
import { CardsHeader } from "@/common";
import { Card, CardContent } from "@/components/ui/card";

interface WeeklyConsistencyStripProps {
	data?: WeeklyConsistencyResult;
	loading?: boolean;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function StatusCell({ status }: { status: ConsistencyStatus }) {
	if (status === "rest" || status === "unplanned") {
		return (
			<div className="size-5 flex items-center justify-center text-muted-foreground/40">
				<MinusIcon className="size-3" weight="bold" />
			</div>
		);
	}
	if (status === "done") {
		return (
			<div className="size-5 flex items-center justify-center bg-primary/15 border border-primary/40 text-primary">
				<CheckIcon className="size-3" weight="bold" />
			</div>
		);
	}
	return (
		<div className="size-5 flex items-center justify-center bg-destructive/10 border border-destructive/30 text-destructive">
			<XIcon className="size-3" weight="bold" />
		</div>
	);
}

export function WeeklyConsistencyStrip({
	data,
	loading = false,
}: WeeklyConsistencyStripProps) {
	if (loading || !data) {
		return (
			<Card size="sm" className="fcard-flat w-full">
				<CardContent className="p-4">
					<div className="h-24 animate-pulse bg-muted/30" />
				</CardContent>
			</Card>
		);
	}

	const { mode, weeks } = data;
	const hasData = weeks.length > 0 && weeks.some((w) => w.planned > 0);

	if (!hasData) {
		return (
			<Card size="sm" className="fcard-flat w-full">
				<CardsHeader
					icon={CheckIcon}
					title="Weekly Consistency"
					trailing={
						<span className="ftext-2xs fmuted">Last 4 weeks</span>
					}
				/>
				<CardContent className="p-4 pt-1">
					<p className="text-xs fmuted italic">
						No planned days to track yet.
					</p>
				</CardContent>
			</Card>
		);
	}

	const totalPlanned = weeks.reduce((s, w) => s + w.planned, 0);
	const totalDone = weeks.reduce((s, w) => s + w.completed, 0);

	// newest week on top — data comes newest-first, so this is already correct
	const weekRows = weeks;

	return (
		<Card size="sm" className="fcard-flat w-full card-ease">
			<CardsHeader
				icon={CheckIcon}
				title="Weekly Consistency"
				trailing={
					<span className="ftext-2xs fmuted">
						{totalDone}/ {totalPlanned} planned days
					</span>
				}
			/>
			<CardContent className="p-4 pt-1">
				{mode === "weekday" ? (
					<div className="fcol2">
						{/* Header row: weekday labels */}
						<div className="grid grid-cols-[3rem_repeat(7,1fr)] gap-1 text-[9px] fupper fmuted items-center">
							<span />
							{WEEKDAYS.map((day) => (
								<span key={day} className="text-center">
									{day}
								</span>
							))}
						</div>

						{/* One row per week, oldest→newest top→bottom reversed
						    so newest sits on top (matches weekRows order) */}
						{weekRows.map((w) => (
							<div
								key={w.weekIndex}
								className="grid grid-cols-[3rem_repeat(7,1fr)] gap-1 items-center"
							>
								<span className="text-[10px] font-medium fmuted">
									{w.label}
								</span>
								{WEEKDAYS.map((day) => {
									const cell = w.days.find(
										(d) => d.weekday === day,
									);
									const status: ConsistencyStatus =
										cell?.status ?? "unplanned";
									return (
										<div
											key={`${w.weekIndex}-${day}`}
											className="flex items-center justify-center"
										>
											<StatusCell status={status} />
										</div>
									);
								})}
							</div>
						))}
					</div>
				) : (
					<div className="grid grid-cols-4 gap-2">
						{weeks.map((w) => (
							<div
								key={w.weekIndex}
								className="border border-border/40 bg-background/50 p-2 text-center"
							>
								<p className="ftext-2xs fupper fmuted">
									{w.label}
								</p>
								<p className="text-sm font-bold text-foreground tabular-nums">
									{w.completed} / {w.planned}
								</p>
								<p className="ftext-2xs fmuted">sessions</p>
							</div>
						))}
					</div>
				)}
			</CardContent>
		</Card>
	);
}
