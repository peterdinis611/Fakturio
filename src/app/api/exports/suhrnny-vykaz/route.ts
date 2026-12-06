import { apiFetchBlob } from "@/shared/api/client";
import { contentDisposition } from "@/shared/lib/content-disposition";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = searchParams.get("year");
  const month = searchParams.get("month");

  try {
    const { blob, filename, contentType } = await apiFetchBlob(
      "/api/exports/suhrnny-vykaz.xml",
      {
        year: year || undefined,
        month: month || undefined,
      },
      "application/xml",
    );

    return new Response(blob, {
      headers: {
        "Content-Type": contentType || "application/xml; charset=utf-8",
        "Content-Disposition": contentDisposition(filename || "sv-dph.xml"),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Export súhrnného výkazu sa nepodaril", {
      status: 502,
    });
  }
}
