import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CardsHeaderSkeleton } from "@/skeletons";

export function WorkoutTableSkeleton({ rows = 4 }: { rows?: number }) {
	return (
		<Card size="sm" className="fcard-flat w-full card-ease">
			<CardsHeaderSkeleton
				titleWidth="w-24"
				trailing={
					<div className="fwrap items-center gap-1.5">
						<Skeleton className="h-5 w-12 rounded-none" />
						<Skeleton className="h-6 w-20 rounded-none" />
					</div>
				}
			/>
			<CardContent className="p-4 pt-1 fcol4">
				<div className="fwb gap-3 p-3 border border-border/40 bg-background/50 rounded-none">
					<div className="fcy gap-1.5">
						<Skeleton className="size-3.5 rounded-sm" />
						<Skeleton className="h-3.5 w-24 rounded-sm" />
					</div>
					<div className="fwrap items-center gap-2">
						<Skeleton className="h-5 w-20 rounded-none" />
						<Skeleton className="h-4 w-24 rounded-sm" />
					</div>
				</div>

				<div className="border border-border/40 overflow-hidden">
					<div className="border-b border-border/60">
						<div className="grid grid-cols-[50%_25%_25%] gap-2 h-8 items-center px-3">
							<Skeleton className="h-3 w-16 rounded-sm" />
							<Skeleton className="h-3 w-12 rounded-sm ml-auto" />
							<Skeleton className="h-3 w-10 rounded-sm ml-auto" />
						</div>
					</div>
					{Array.from({ length: rows }).map((_, i) => (
						<div
							key={i}
							className="grid grid-cols-[50%_25%_25%] gap-2 items-center px-3 py-2.5 border-b border-border/40 last:border-b-0"
						>
							<div className="fcy gap-2 min-w-0">
								<Skeleton className="size-3.5 rounded-sm sh0" />
								<Skeleton className="h-3.5 w-28 rounded-sm" />
								{i === 0 && (
									<Skeleton className="size-3 rounded-sm" />
								)}
							</div>
							<Skeleton className="h-3.5 w-14 rounded-sm ml-auto" />
							<Skeleton className="h-3.5 w-8 rounded-sm ml-auto" />
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}
