import { apiFetchBlob } from "@/shared/api/client";
import { contentDisposition } from "@/shared/lib/content-disposition";

export async function GET() {
  try {
    const { blob, filename, contentType } = await apiFetchBlob(
      "/api/exports/customers.csv",
      undefined,
      "text/csv",
    );

    return new Response(blob, {
      headers: {
        "Content-Type": contentType || "text/csv; charset=utf-8",
        "Content-Disposition": contentDisposition(
          filename || "zakaznici.csv",
        ),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Export zákazníkov sa nepodaril", { status: 502 });
  }
}
