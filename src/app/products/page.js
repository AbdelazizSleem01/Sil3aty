import { redirect } from "next/navigation";

export default async function ProductsPage({ searchParams }) {
  const params = (await searchParams) || {};
  const filter = String(params.filter || "").toLowerCase();

  if (filter === "discounted" || filter === "sale" || filter === "offers") {
    redirect("/discounted");
  }
  if (filter === "top-selling" || filter === "bestsellers" || filter === "top") {
    redirect("/top-selling");
  }
  if (filter === "featured") {
    redirect("/featured-products");
  }

  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === "string" && v) qs.set(k, v);
  }
  const query = qs.toString();
  redirect(query ? `/product?${query}` : "/product");
}
