import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function QuickStatsSkeleton({ count = 4 }: { count?: number }) {
	return (
		<div className="grid grid-cols-2 md:grid-cols-4 gap-3">
			{Array.from({ length: count }).map((_, i) => (
				<Card
					key={i}
					size="sm"
					className="relative fcard-flat hover:border-primary/50"
				>
					<CardHeader className="flex fcb space-y-0 pb-2">
						<Skeleton className="h-3 w-20 rounded-sm" />
						<Skeleton className="size-8 rounded-md" />
					</CardHeader>
					<CardContent>
						<div className="flex items-baseline justify-between gap-2 min-h-8">
							<Skeleton className="h-7 w-24 rounded-sm" />
						</div>
						<div className="fcy mt-1.5 gap-1.5 h-4">
							<Skeleton className="h-3 w-28 rounded-sm" />
						</div>
					</CardContent>
				</Card>
			))}
		</div>
	);
}
