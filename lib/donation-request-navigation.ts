export function getDonationRequestBackHref(role: string | null | undefined) {
  return role === "volunteer"
    ? "/dashboard/all-blood-donation-request"
    : "/donation-requests";
}
