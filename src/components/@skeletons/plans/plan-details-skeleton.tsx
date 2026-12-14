import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CardsHeaderSkeleton } from "@/skeletons";

export function PlanDetailsCardSkeleton({
	dayCount = 3,
}: {
	dayCount?: number;
}) {
	return (
		<Card size="sm" className="fcard-flat card-ease">
			<CardsHeaderSkeleton
				titleWidth="w-40"
				trailing={<Skeleton className="h-7 w-20 rounded-none" />}
			/>
			<CardContent className="p-4 pt-1 fcol2">
				<Skeleton className="h-3 w-28 rounded-sm" />
				<div className="space-y-1.5">
					{Array.from({ length: dayCount }).map((_, i) => (
						<div
							key={i}
							className="w-full fcb p-2.5 border border-border/40 bg-background/50"
						>
							<div className="fcy gap-2 min-w-0">
								<Skeleton className="h-5 w-12 rounded-none" />
								<Skeleton className="h-3 w-24 rounded-sm" />
							</div>
							<div className="fcy gap-1">
								<Skeleton className="size-6 rounded-sm" />
								<Skeleton className="size-3.5 rounded-sm" />
							</div>
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}
