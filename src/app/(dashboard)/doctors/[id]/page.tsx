import type { Metadata } from "next";
import { DoctorDetail } from "@/features/doctors/doctor-detail";

export const metadata: Metadata = { title: "Doctor profile" };

export default async function DoctorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DoctorDetail id={id} />;
}
