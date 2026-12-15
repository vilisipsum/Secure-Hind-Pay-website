import Link from "next/link";
import { adminURL } from "@/lib/admin/model";

export function Pager({
  tab,
  page,
  count,
  size,
}: {
  tab: string;
  page: number;
  count: number;
  size: number;
}) {
  if (count <= size && page === 1) return null;
  return (
    <nav className="ad-actions" aria-label="Pagination">
      {page > 1 && <Link href={adminURL(tab, { page: String(page - 1) })}>Previous</Link>}
      <span>
        Page {page} of {Math.max(1, Math.ceil(count / size))}
      </span>
      {page * size < count && <Link href={adminURL(tab, { page: String(page + 1) })}>Next</Link>}
    </nav>
  );
}
