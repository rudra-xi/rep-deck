import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CardsHeaderSkeleton } from "@/skeletons";

export function DataQualityCardSkeleton() {
	return (
		<Card size="sm" className="fcard-flat card-ease">
			<CardsHeaderSkeleton titleWidth="w-28" />
			<CardContent className="p-4 pt-1 fcol2_5">
				<div className="grid grid-cols-2 gap-2">
					<div className="p-2 border border-border/40 bg-background/50 rounded-none space-y-1">
						<Skeleton className="h-2.5 w-16 rounded-sm" />
						<Skeleton className="h-3.5 w-20 rounded-sm" />
					</div>
					<div className="p-2 border border-border/40 bg-background/50 rounded-none space-y-1">
						<Skeleton className="h-2.5 w-20 rounded-sm" />
						<Skeleton className="h-3.5 w-24 rounded-sm" />
					</div>
				</div>
				<Skeleton className="h-3.5 w-full rounded-sm" />
			</CardContent>
		</Card>
	);
}
