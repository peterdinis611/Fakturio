import { apiFetchBlob } from "@/shared/api/client";
import { contentDisposition } from "@/shared/lib/content-disposition";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const disposition =
    searchParams.get("disposition") === "attachment"
      ? "attachment"
      : "inline";

  try {
    const { blob, filename, contentType } = await apiFetchBlob(
      `/api/invoices/${id}/ubl`,
    );
    const name = filename || `faktura-${id}.ubl.xml`;
    return new Response(blob, {
      headers: {
        "Content-Type": contentType || "application/xml",
        "Content-Disposition": contentDisposition(name, disposition),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("UBL sa nepodarilo načítať", { status: 502 });
  }
}
