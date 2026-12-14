import type { Metadata } from "next";
import { RecordsView } from "@/features/records/records-view";

export const metadata: Metadata = { title: "Medical Records" };

export default function RecordsPage() {
  return <RecordsView />;
}
