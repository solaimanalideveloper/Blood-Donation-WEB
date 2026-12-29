import { api } from "@/lib/api";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded"
  | "partially_refunded";

export interface CheckoutSession {
  url: string;
  sessionId: string;
  fundingId: string;
}

export interface PaymentStatusResponse {
  sessionId: string;
  status: PaymentStatus;
  sessionStatus: "open" | "complete" | "expired" | null;
  stripePaymentStatus: "paid" | "unpaid" | "no_payment_required";
  amount: number;
  currency: string;
  verifiedAt: string | null;
  fundingId: string;
}

export async function createCheckoutSession(fundingId: string) {
  const response = await api.postProtected<CheckoutSession>("/payments/checkout", { fundingId });
  if (!response.data?.url || !response.data.sessionId) {
    throw new Error("The checkout response was incomplete.");
  }
  return response.data;
}

export async function getPaymentStatus(sessionId: string) {
  const response = await api.getProtected<PaymentStatusResponse>(
    `/payments/${encodeURIComponent(sessionId)}`,
  );
  if (!response.data) {
    throw new Error("The payment status response was incomplete.");
  }
  return response.data;
}
