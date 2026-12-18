import CasePlayPage from "@/components/CasePlayPage";
import { phantomCase } from "@/data/case";

export const dynamicParams = true;

export function generateStaticParams() {
  return [{ slug: phantomCase.slug }];
}

export default async function CasePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CasePlayPage slug={slug} />;
}
