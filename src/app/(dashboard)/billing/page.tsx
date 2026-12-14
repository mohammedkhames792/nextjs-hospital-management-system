import type { Metadata } from "next";
import { BillingView } from "@/features/billing/billing-view";

export const metadata: Metadata = { title: "Billing" };

export default function BillingPage() {
  return <BillingView />;
}
