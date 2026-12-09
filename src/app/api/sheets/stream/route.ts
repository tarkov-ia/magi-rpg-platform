import { requireSession } from "@/lib/auth-http";
import { sheetBus } from "@/lib/local-store";
import { SheetRecord } from "@/lib/magi-data";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `event: connected\ndata: ${JSON.stringify({ role: user.role, userId: user.id })}\n\n`
        )
      );

      const onUpdate = (payload: { ownerId: string; record: SheetRecord }) => {
        // Strict isolation: players only receive updates for their own sheet; ADM receives all
        if (user.role !== "admin" && payload.ownerId !== user.id) {
          return;
        }
        try {
          controller.enqueue(
            encoder.encode(
              `event: sheet-updated\ndata: ${JSON.stringify(payload)}\n\n`
            )
          );
        } catch {
          // Stream closed
        }
      };

      const onDelete = (payload: { ownerId: string }) => {
        if (user.role !== "admin" && payload.ownerId !== user.id) {
          return;
        }
        try {
          controller.enqueue(
            encoder.encode(
              `event: sheet-deleted\ndata: ${JSON.stringify(payload)}\n\n`
            )
          );
        } catch {
          // Stream closed
        }
      };

      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keep-alive\n\n"));
        } catch {
          clearInterval(keepAlive);
        }
      }, 20000);

      sheetBus.on("sheet-updated", onUpdate);
      sheetBus.on("sheet-deleted", onDelete);

      req.signal.addEventListener("abort", () => {
        clearInterval(keepAlive);
        sheetBus.off("sheet-updated", onUpdate);
        sheetBus.off("sheet-deleted", onDelete);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
