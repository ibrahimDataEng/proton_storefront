import { notFound } from "next/navigation";
import { type Metadata } from "next";
import edjsHTML from "editorjs-html";
import xss from "xss";
import { getTranslations } from "next-intl/server";
import dynamic from "next/dynamic";
import { PageGetBySlugDocument } from "@/gql/graphql";
import { executeGraphQL } from "@/lib/graphql";
import { getSaleorLanguage } from "@/lib/saleor-language";
import { parseAboutContent } from "@/lib/parseAboutContent";
import { Container } from "@/ui/components/Container";

const ContactPageClient = dynamic(() =>
	import("@/ui/components/contact/ContactPageClient").then((m) => m.ContactPageClient),
);
const WholesalePageClient = dynamic(() =>
	import("@/ui/components/wholesale/WholesalePageClient").then((m) => m.WholesalePageClient),
);
const SupplierPageClient = dynamic(() =>
	import("@/ui/components/supplier/SupplierPageClient").then((m) => m.SupplierPageClient),
);
const CareersPageClient = dynamic(() =>
	import("@/ui/components/careers/CareersPageClient").then((m) => m.CareersPageClient),
);
const AboutPageClient = dynamic(() =>
	import("@/ui/components/about/AboutPageClient").then((m) => m.AboutPageClient),
);

const parser = edjsHTML();

export const generateMetadata = async (props: {
	params: Promise<{ slug: string; locale: string }>;
}): Promise<Metadata> => {
	const params = await props.params;

	if (params.slug === "contact-us") {
		const t = await getTranslations({ locale: params.locale, namespace: "contact" });
		return {
			title: `${t("title")} · Tawasi Plus`,
			description: t("subtitle"),
		};
	}

	if (params.slug === "wholesale") {
		const t = await getTranslations({ locale: params.locale, namespace: "wholesale" });
		return {
			title: `${t("hero.headline")} · Tawasi Plus`,
			description: t("hero.subtitle"),
		};
	}

	if (params.slug === "become-supplier") {
		const t = await getTranslations({ locale: params.locale, namespace: "supplier" });
		return {
			title: `${t("meta.title")} · Tawasi Plus`,
			description: t("meta.description"),
		};
	}

	if (params.slug === "careers") {
		const t = await getTranslations({ locale: params.locale, namespace: "careers.meta" });
		return {
			title: `${t("title")} · Tawasi Plus`,
			description: t("description"),
		};
	}

	const language = getSaleorLanguage(params.locale);

	const { page } = await executeGraphQL(PageGetBySlugDocument, {
		variables: { slug: params.slug, language },
		revalidate: 1,
	});

	if (!page) {
		return { title: "Page · Tawasi Plus", description: "" };
	}

	const localizedPage = params.locale === "ar" && page.translation ? page.translation : page;

	if (params.slug === "about") {
		const title = localizedPage?.title || (params.locale === "ar" ? "نحن" : "About Us");
		return {
			title: `${title} · Tawasi Plus`,
			description: localizedPage?.seoDescription || undefined,
		};
	}

	return {
		title: `${localizedPage?.seoTitle || localizedPage?.title || "Page"} · Tawasi Plus`,
		description: localizedPage?.seoDescription || localizedPage?.title,
	};
};

export default async function Page(props: { params: Promise<{ slug: string; locale: string }> }) {
	const params = await props.params;

	if (params.slug === "contact-us") {
		return <ContactPageClient />;
	}

	if (params.slug === "wholesale") {
		return <WholesalePageClient />;
	}

	if (params.slug === "become-supplier") {
		return <SupplierPageClient />;
	}

	if (params.slug === "careers") {
		return <CareersPageClient />;
	}

	const language = getSaleorLanguage(params.locale);

	const { page } = await executeGraphQL(PageGetBySlugDocument, {
		variables: { slug: params.slug, language },
		revalidate: 1,
	});

	if (!page) notFound();

	const localizedPage = params.locale === "ar" && page.translation ? page.translation : page;
	const title = localizedPage?.title || "Page";

	if (params.slug === "about") {
		const parsed = parseAboutContent(localizedPage?.content);
		if (parsed) {
			return <AboutPageClient data={parsed} />;
		}
		// Unexpected content structure (e.g. edited in the Dashboard in a way
		// that breaks the 4-header-section assumption) — fall through to the
		// generic prose renderer below instead of crashing the page.
	}

	const contentJson = localizedPage?.content ? JSON.parse(localizedPage.content) : null;
	const contentHtml = contentJson ? parser.parse(contentJson) : null;

	return (
		<Container className="pb-16 pt-8">
			<h1 className="text-3xl font-semibold text-content-primary">{title}</h1>
			{contentHtml && (
				<div className="prose mt-6 max-w-none prose-headings:text-content-primary prose-p:text-content-secondary prose-a:text-brand-primary prose-strong:text-content-primary">
					{contentHtml.map((html, index) => (
						<div key={index} dangerouslySetInnerHTML={{ __html: xss(html) }} />
					))}
				</div>
			)}
		</Container>
	);
}
