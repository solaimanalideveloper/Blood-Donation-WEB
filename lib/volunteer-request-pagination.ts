export function reconcileRequestPage(
  currentPage: number,
  total: number,
  totalPages: number,
) {
  const lastValidPage = Math.max(1, totalPages);
  if (currentPage <= lastValidPage) {
    return { page: currentPage, needsRefetch: false };
  }
  if (total === 0) {
    return { page: 1, needsRefetch: false };
  }
  return { page: lastValidPage, needsRefetch: true };
}
