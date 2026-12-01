import { zodResolver } from "@hookform/resolvers/zod";
import {
	noop,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import type { GetServerSidePropsContext } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { useForm } from "react-hook-form";
import { ContactForm } from "~/components/contact-form";
import { Form } from "~/components/ui/form";
import { createPrefetchHelpers } from "~/server/api/prefetch";
import { updateContactSchema } from "~/server/db/schema";
import { useTRPC } from "~/utils/api";

export async function getServerSideProps(
	context: GetServerSidePropsContext<{ contactId: string }>,
) {
	if (typeof context.query.contactId !== "string") {
		return {
			notFound: true,
		};
	}

	const helpers = createPrefetchHelpers();

	await helpers.queryClient
		.query(
			helpers.trpc.contact.getById.queryOptions({
				id: context.query.contactId,
			}),
		)
		.catch(noop);

	return {
		props: {
			contactId: context.query.contactId,
			trpcState: helpers.dehydrate(),
		},
	};
}

export default function UpdateContactPage({
	contactId,
}: {
	contactId: string;
}) {
	const api = useTRPC();
	const { data: contact } = useQuery(
		api.contact.getById.queryOptions({
			id: contactId,
		}),
	);

	if (!contact) {
		throw new Error("Unreachable");
	}

	const router = useRouter();
	const queryClient = useQueryClient();

	const { mutate: updateContact, isPending } = useMutation(
		api.contact.update.mutationOptions({
			onSettled: () =>
				queryClient.invalidateQueries(
					api.contact.getById.queryFilter({
						id: contact.id,
					}),
				),
		}),
	);

	const form = useForm({
		resolver: zodResolver(updateContactSchema),
		values: {
			id: contact.id,
			firstName: contact.firstName ?? undefined,
			lastName: contact.lastName ?? undefined,
			address1: contact.address1 ?? undefined,
			address2: contact.address2 ?? undefined,
			city: contact.city ?? undefined,
			state: contact.state ?? undefined,
			zip: contact.zip ?? undefined,
			email: contact.email ?? undefined,
			phoneNumber: contact.phoneNumber,
			notes: contact.notes ?? undefined,
		},
	});

	return (
		<div className="min-h-screen p-4">
			<div className="text-primary-foreground flex items-center justify-between pb-4">
				<Link href={`/contacts/${contact.id}`} className="flex items-center">
					<span className="text-sm">Cancel</span>
				</Link>
				<button
					type="submit"
					className="text-primary-foreground text-sm"
					form="update-contact"
					disabled={isPending}
				>
					Done
				</button>
			</div>

			<Form {...form}>
				<div className="p-4">
					<ContactForm
						id="update-contact"
						onSubmit={form.handleSubmit((values) => {
							updateContact(values, {
								onSuccess: () => void router.push(`/contacts/${contact.id}`),
							});
						})}
					/>
				</div>
			</Form>
		</div>
	);
}
