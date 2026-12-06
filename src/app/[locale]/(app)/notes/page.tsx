import { Suspense } from "react";
import { io } from "next/cache";
import { getTranslations } from "next-intl/server";
import { listNotes } from "@/features/notes/api/notes";
import { PageHeader } from "@/widgets/app-shell/page-header";
import { NotesBoard } from "@/widgets/notes/notes-board";
import { SectionLoader } from "@/shared/ui/spinner";

export async function generateMetadata() {
  const t = await getTranslations("Notes");
  return { title: t("title") };
}

export default function NotesPage() {
  return (
    <Suspense fallback={<NotesPageFallback />}>
      <NotesPageBody />
    </Suspense>
  );
}

function NotesPageFallback() {
  return (
    <div>
      <div className="mb-5 space-y-2" aria-hidden>
        <div className="h-[22px] w-36 rounded-[3px] bg-raised" />
        <div className="h-4 max-w-md rounded-[3px] bg-raised/80" />
      </div>
      <SectionLoader rows={6} className="mt-2" />
    </div>
  );
}

async function NotesPageBody() {
  await io();

  const t = await getTranslations("Notes");
  const data = await listNotes({ pageSize: 100 });
  const pinned = data.items.filter((n) => n.isPinned).length;

  return (
    <div>
      <PageHeader
        title={t("title")}
        description={t("description")}
        ledger={
          <>
            <span>{data.totalCount}</span>
            {pinned > 0 ? <span>{t("pinned", { count: pinned })}</span> : null}
          </>
        }
      />
      <NotesBoard items={data.items} />
    </div>
  );
}
