"use client";

import { ProtectedRoute } from "@/App";
import DeliveryDetail from "@/pages/DeliveryDetail";

export default function DeliveryPage({ params }: { params: { id: string } }) {
  return <ProtectedRoute><DeliveryDetail params={params} /></ProtectedRoute>;
}
