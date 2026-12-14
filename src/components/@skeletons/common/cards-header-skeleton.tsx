import { CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib";

export function CardsHeaderSkeleton({
	titleWidth = "w-32",
	trailing,
}: {
	titleWidth?: string;
	trailing?: React.ReactNode | true;
}) {
	return (
		<CardHeader className="p-4 pb-2 flex fcb">
			<div className="fcy gap-2.5 min-w-0">
				<Skeleton className="size-7 rounded-md sh0" />
				<Skeleton className={cn("h-3 rounded-sm", titleWidth)} />
			</div>
			{trailing === true ? (
				<Skeleton className="size-7 rounded-md sh0" />
			) : (
				trailing
			)}
		</CardHeader>
	);
}
