import { apiFetchBlob } from "@/shared/api/client";
import { contentDisposition } from "@/shared/lib/content-disposition";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = searchParams.get("year");
  const month = searchParams.get("month");

  try {
    const { blob, filename, contentType } = await apiFetchBlob(
      "/api/exports/edane/kontrolny-vykaz.xml",
      {
        year: year || undefined,
        month: month || undefined,
      },
      "application/xml",
    );

    return new Response(blob, {
      headers: {
        "Content-Type": contentType || "application/xml; charset=utf-8",
        "Content-Disposition": contentDisposition(
          filename || "edane-kvdph.xml",
        ),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Export eDane KV sa nepodaril", { status: 502 });
  }
}
