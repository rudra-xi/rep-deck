import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CardsHeaderSkeleton } from "@/skeletons";

export function TrainingFrequencyCardSkeleton() {
	return (
		<Card size="sm" className="fcard-flat overflow-hidden card-ease">
			<CardsHeaderSkeleton titleWidth="w-40" />
			<CardContent className="p-4 pt-1 fcol3">
				<div className="grid grid-cols-2 gap-2">
					{Array.from({ length: 2 }).map((_, i) => (
						<div
							key={i}
							className="fcy gap-2 bg-secondary/30 border border-secondary/60 p-2 rounded-md"
						>
							<Skeleton className="size-4 rounded-sm sh0" />
							<div className="fcol leading-tight gap-1 min-w-0">
								<Skeleton className="h-2.5 w-16 rounded-sm" />
								<Skeleton className="h-3.5 w-20 rounded-sm" />
							</div>
						</div>
					))}
				</div>
				<Skeleton className="mx-auto aspect-square max-h-[200px] w-full rounded-none" />
				<div className="fcb pt-2 border-t border-border/40">
					<Skeleton className="h-3 w-24 rounded-sm" />
					<Skeleton className="h-3 w-20 rounded-sm" />
				</div>
			</CardContent>
		</Card>
	);
}
