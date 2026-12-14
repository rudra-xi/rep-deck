import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CardsHeaderSkeleton } from "@/skeletons";

export function GoalTrackerSkeleton() {
	return (
		<Card size="sm" className="fcard-flat w-full card-ease">
			{/* Header: title + New button (no count) */}
			<CardsHeaderSkeleton
				titleWidth="w-16"
				trailing={<Skeleton className="h-6 w-14 rounded-none" />}
			/>
			<CardContent className="p-4 pt-1 fcol3">
				{/* Active / Completed toggle strip */}
				<div className="grid grid-cols-2 gap-1 p-0.5 border border-border/50 bg-background/50 rounded-none">
					{Array.from({ length: 2 }).map((_, i) => (
						<div
							key={i}
							className="h-7 flex items-center justify-center gap-1.5 px-2"
						>
							<Skeleton className="size-3.5 rounded-sm" />
							<Skeleton className="h-2.5 w-12 rounded-sm" />
							<Skeleton className="h-2 w-3 rounded-sm" />
						</div>
					))}
				</div>

				{/* 3 goal rows */}
				<div className="fcol3">
					{Array.from({ length: 3 }).map((_, i) => (
						<GoalRowSkeleton key={i} />
					))}
				</div>
			</CardContent>
		</Card>
	);
}

function GoalRowSkeleton() {
	return (
		<div className="border border-border/40 bg-background/50 p-3 fcol2">
			{/* Row 1: title + type badge + metric label | 3 action buttons */}
			<div className="fcb gap-2">
				<div className="fcy gap-1.5 min-w-0">
					<Skeleton className="h-3.5 w-28 rounded-sm" />
					<Skeleton className="h-4 w-14 rounded-none" />
					<Skeleton className="h-3 w-12 rounded-sm" />
				</div>
				<div className="fcy gap-0.5 shrink-0">
					<Skeleton className="size-7 rounded-none" />
					<Skeleton className="size-7 rounded-none" />
					<Skeleton className="size-7 rounded-none" />
				</div>
			</div>

			{/* Row 2: Current [value] → [value] */}
			<div className="fcy gap-2">
				<Skeleton className="h-3 w-12 rounded-sm" />
				<Skeleton className="h-3.5 w-14 rounded-sm" />
				<Skeleton className="h-3 w-3 rounded-sm" />
				<Skeleton className="h-3.5 w-14 rounded-sm" />
			</div>

			{/* Row 3: Progress bar */}
			<Skeleton className="h-1.5 w-full rounded-none" />

			{/* Row 4: percent | pace + eta + target date */}
			<div className="fcb gap-2">
				<Skeleton className="h-2.5 w-6 rounded-sm" />
				<div className="fcy gap-2 justify-end">
					<Skeleton className="h-2.5 w-14 rounded-sm" />
					<Skeleton className="h-2.5 w-12 rounded-sm" />
					<Skeleton className="h-2.5 w-20 rounded-sm" />
				</div>
			</div>
		</div>
	);
}
