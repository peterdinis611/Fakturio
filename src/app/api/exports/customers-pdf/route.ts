import { apiFetchBlob } from "@/shared/api/client";
import { contentDisposition } from "@/shared/lib/content-disposition";

export async function GET() {
  try {
    const { blob, filename, contentType } = await apiFetchBlob(
      "/api/exports/customers.pdf",
      undefined,
      "application/pdf",
    );

    return new Response(blob, {
      headers: {
        "Content-Type": contentType || "application/pdf",
        "Content-Disposition": contentDisposition(
          filename || "zakaznici.pdf",
        ),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Export zákazníkov do PDF sa nepodaril", { status: 502 });
  }
}
