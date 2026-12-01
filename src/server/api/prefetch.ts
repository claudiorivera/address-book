import { dehydrate } from "@tanstack/react-query";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { appRouter } from "~/server/api/root";
import { db } from "~/server/db";
import { makeQueryClient } from "~/utils/query-client";

export function createPrefetchHelpers() {
	const queryClient = makeQueryClient();
	const trpc = createTRPCOptionsProxy({
		router: appRouter,
		ctx: { db },
		queryClient,
	});

	return {
		trpc,
		queryClient,
		// Data is serialized by the query client's `serializeData` (superjson)
		dehydrate: () => dehydrate(queryClient),
	};
}
