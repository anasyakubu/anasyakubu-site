import { useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import { usePage } from "../content/PagesContext";
import { SectionList } from "../components/sections";
import { useSeo } from "../components/site/ui";
import { useReveal } from "./reveal";
import NotFound from "./NotFound";

export default function DynamicPage({ slugOverride }: { slugOverride?: string }) {
  const params = useParams();
  const slug = slugOverride || params.slug || "home";
  const { hash } = useLocation();
  const { page, status } = usePage(slug);
  useSeo(page && !page.isHome ? page.seo?.title || page.title : undefined, page?.seo?.description, page?.seo?.image);
  useReveal(page);
  useEffect(() => {
    if (!page || !hash) return;
    const t = window.setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
    return () => window.clearTimeout(t);
  }, [page, hash]);

  if (status === "loading") return <div className="flex min-h-[70vh] items-center justify-center"><img src="/brand/mark.png" alt="" className="h-10 w-auto animate-pulse opacity-40" /></div>;
  if (!page) return <NotFound />;
  return <SectionList sections={page.sections || []} />;
}
