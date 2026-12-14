import type { Metadata } from "next";
import { BedsView } from "@/features/beds/beds-view";

export const metadata: Metadata = { title: "Beds & Rooms" };

export default function BedsPage() {
  return <BedsView />;
}
