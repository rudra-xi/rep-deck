import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CardsHeaderSkeleton } from "@/skeletons";

export function SessionHistoryListSkeleton({ rows = 4 }: { rows?: number }) {
	return (
		<Card size="sm" className="fcard-flat card-ease">
			<CardsHeaderSkeleton titleWidth="w-40" />
			<CardContent className="p-4 pt-1 fcol4">
				<Skeleton className="h-35 w-full rounded-none border-b border-border/30" />
				<div className="divide-y divide-border/30">
					{Array.from({ length: rows }).map((_, i) => (
						<div key={i} className="py-2.5 fcb px-1">
							<div className="space-y-1.5 min-w-0">
								<div className="fcy gap-2">
									<Skeleton className="h-3 w-28 rounded-sm" />
									<Skeleton className="h-4 w-32 rounded-sm" />
								</div>
								<Skeleton className="h-3 w-40 rounded-sm" />
							</div>
							<Skeleton className="h-3 w-24 rounded-sm sh0" />
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}
