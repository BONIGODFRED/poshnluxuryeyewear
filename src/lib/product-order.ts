const featuredIds = [
  "74d0f069-887e-44be-b4cf-d65c8d0db277",
  "10fa326e-7fed-47ef-bcc7-574b929bc509",
  "0ea6b809-c6de-4934-aa64-5be92068d70b",
  "6a2059df-9fd1-4acb-b79b-39416b80d9d3",
];

/** Keep owner-selected frames first without changing the catalogue or other sorting modes. */
export function orderFeaturedProducts<T extends { id: string }>(products: T[]): T[] {
  const rank = (id: string) => {
    const index = featuredIds.indexOf(id);
    return index < 0 ? featuredIds.length : index;
  };
  return [...products].sort((a, b) => rank(a.id) - rank(b.id));
}