import Link from "next/link";
import { Shelf } from "@/components/home/Shelf";
import { Avatar } from "@/components/ui/Price";
import { ANNOUNCEMENTS } from "@/lib/experts";
import { SHELF_MAX } from "@/lib/home";

/** The way into "Explain my alert", then the experts' sample announcements. Everything here is labelled as a sample. */
export function ExpertShelf() {
  return (
    <Shelf title="Experts" hint="Sample profiles. Demo booking, no payment" tint="bg-tint-experts" seeAll="/experts">
      {[
        <Link key="explain" href="/experts#explain" className="card flex h-full min-w-0 flex-col p-3">
          <span className="block text-name font-medium">Explain my alert</span>
          <span className="mt-1 block text-sm text-ink-soft">Explains filings and concepts. No views on individual stocks.</span>
          <span className="mt-auto pt-2">
            <span className="btn-primary w-full">Choose an expert</span>
          </span>
        </Link>,
        ...ANNOUNCEMENTS.slice(0, SHELF_MAX - 1).map((a) => (
          <Link key={a.id} href="/experts" className="card flex h-full min-w-0 flex-col p-3">
            <span className="flex min-w-0 items-start gap-2">
              <Avatar symbol={a.by} name={a.by} size={36} />
              <span className="line-clamp-3 min-w-0 flex-1 break-words text-name font-medium">{a.title}</span>
            </span>
            <span className="mt-auto block truncate pt-2 text-xs text-ink-faint">
              {a.by} · {a.when} · Sample post
            </span>
          </Link>
        )),
      ]}
    </Shelf>
  );
}
