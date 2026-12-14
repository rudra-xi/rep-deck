import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CardsHeaderSkeleton } from "@/skeletons";

export function WeeklyConsistencySkeleton() {
	return (
		<Card size="sm" className="fcard-flat w-full card-ease">
			<CardsHeaderSkeleton
				titleWidth="w-40"
				trailing={<Skeleton className="h-3 w-28 rounded-sm" />}
			/>
			<CardContent className="p-4 pt-1">
				<div className="fcol2">
					{/* Header row: 7 weekday labels */}
					<div className="grid grid-cols-[3rem_repeat(7,1fr)] gap-1">
						<span />
						{Array.from({ length: 7 }).map((_, i) => (
							<Skeleton
								key={i}
								className="h-2.5 w-6 mx-auto rounded-sm"
							/>
						))}
					</div>
					{/* 4 week rows */}
					{Array.from({ length: 4 }).map((_, w) => (
						<div
							key={w}
							className="grid grid-cols-[3rem_repeat(7,1fr)] gap-1 items-center"
						>
							<Skeleton className="h-3 w-10 rounded-sm" />
							{Array.from({ length: 7 }).map((_, d) => (
								<div
									key={d}
									className="flex items-center justify-center"
								>
									<Skeleton className="size-5 rounded-none" />
								</div>
							))}
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}
