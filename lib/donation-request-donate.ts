type DonationStatus = "pending" | "inprogress" | "done" | "canceled";

export function canAcceptDonation(
  status: DonationStatus,
  role: string | undefined,
  accountStatus: string | undefined,
  isRequester: boolean,
) {
  return (
    status === "pending" &&
    role === "donor" &&
    accountStatus === "active" &&
    !isRequester
  );
}
