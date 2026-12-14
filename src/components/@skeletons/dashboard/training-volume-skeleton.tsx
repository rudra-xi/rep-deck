import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CardsHeaderSkeleton } from "@/skeletons";

export function TrainingVolumeSkeleton() {
	return (
		<Card size="sm" className="fcard-flat w-full card-ease">
			<CardsHeaderSkeleton
				titleWidth="w-32"
				trailing={<Skeleton className="h-3 w-28 rounded-sm" />}
			/>
			<CardContent className="p-4 pt-1 fcol3">
				{/* Key stat row */}
				<div className="fwrap fcb gap-3">
					<div className="fcol1">
						<Skeleton className="h-2.5 w-16 rounded-sm" />
						<Skeleton className="h-5 w-20 rounded-sm" />
					</div>
					<div className="fcol1 items-end">
						<Skeleton className="h-2.5 w-20 rounded-sm" />
						<Skeleton className="h-4 w-12 rounded-sm" />
					</div>
				</div>
				{/* Chart area */}
				<Skeleton className="h-20 w-full rounded-none" />
				{/* Footer caption */}
				<Skeleton className="h-2.5 w-2/3 rounded-sm" />
			</CardContent>
		</Card>
	);
}
