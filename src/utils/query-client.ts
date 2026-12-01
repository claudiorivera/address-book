import { QueryClient } from "@tanstack/react-query";
import superjson from "superjson";

export function makeQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				// Avoid refetching immediately on the client after SSR
				staleTime: 30 * 1000,
			},
			dehydrate: {
				serializeData: superjson.serialize,
			},
			hydrate: {
				deserializeData: superjson.deserialize,
			},
		},
	});
}
