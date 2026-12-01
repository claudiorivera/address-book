/**
 * This is the client-side entrypoint for your tRPC API. It is used to create the `api` object which
 * contains the Next.js App-wrapper, as well as your type-safe React Query hooks.
 *
 * We also create a few inference helpers for input and output types.
 */

import {
	type DehydratedState,
	HydrationBoundary,
	QueryClientProvider,
} from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink, loggerLink } from "@trpc/client";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import type { AppType } from "next/app";
import { useState } from "react";
import superjson from "superjson";
import { env } from "~/env.mjs";
import type { AppRouter } from "~/server/api/root";
import { makeQueryClient } from "~/utils/query-client";

function getBaseUrl() {
	if (typeof window !== "undefined") return ""; // browser should use relative url
	if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`; // SSR should use vercel url
	return `http://localhost:${process.env.PORT ?? 3000}`; // dev SSR should use localhost
}

/** A set of type-safe react-query hooks for your tRPC API. */
export const { TRPCProvider, useTRPC, useTRPCClient } =
	createTRPCContext<AppRouter>();

/**
 * Was `config` in `createTRPCNext`. `withTRPC` calls it once per mount,
 * on the server and in the browser, without `ctx`.
 */
function getConfig() {
	return {
		/**
		 * Links used to determine request flow from client to server.
		 *
		 * @see https://trpc.io/docs/links
		 */
		links: [
			loggerLink({
				enabled: (opts) =>
					env.NODE_ENV === "development" ||
					(opts.direction === "down" && opts.result instanceof Error),
			}),
			httpBatchLink({
				/**
				 * Transformer used for data de-serialization from the server.
				 *
				 * @see https://trpc.io/docs/data-transformers
				 */
				transformer: superjson,
				url: `${getBaseUrl()}/api/trpc`,
			}),
		],
	};
}

export function makeTRPCClient() {
	return createTRPCClient<AppRouter>({
		links: getConfig().links,
	});
}

/**
 * Was `trpc.withTRPC`. Provides the tRPC and query clients to the app, and
 * hydrates the `trpcState` a page's `getStaticProps` or
 * `getServerSideProps` returns.
 */
export function withTRPC<TInitialProps extends object>(
	App: AppType<TInitialProps>,
): AppType<TInitialProps> {
	const WithTRPC: AppType<TInitialProps> = (props) => {
		const [queryClient] = useState(makeQueryClient);
		const [trpcClient] = useState(makeTRPCClient);

		const pageProps = props.pageProps as
			| {
					trpcState?: DehydratedState;
			  }
			| undefined;

		return (
			<QueryClientProvider client={queryClient}>
				<TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
					<HydrationBoundary state={pageProps?.trpcState}>
						<App {...props} />
					</HydrationBoundary>
				</TRPCProvider>
			</QueryClientProvider>
		);
	};

	const appGetInitialProps = App.getInitialProps?.bind(App);

	if (appGetInitialProps) {
		// Like classic `withTRPC`: Next.js gets `{ pageProps }`, never `undefined`
		WithTRPC.getInitialProps = async (ctx) => {
			const initialProps = (await appGetInitialProps(ctx)) as {
				pageProps?: unknown;
			};

			return {
				pageProps: initialProps.pageProps ?? {},
			} as unknown as TInitialProps;
		};
	}

	return WithTRPC;
}

/**
 * Inference helper for inputs.
 *
 * @example type HelloInput = RouterInputs['example']['hello']
 */
export type RouterInputs = inferRouterInputs<AppRouter>;

/**
 * Inference helper for outputs.
 *
 * @example type HelloOutput = RouterOutputs['example']['hello']
 */
export type RouterOutputs = inferRouterOutputs<AppRouter>;
