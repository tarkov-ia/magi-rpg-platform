import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth-http";
import {
  deleteSheetForOwner,
  getOrCreatePlayerSheet,
  getPlayerSheet,
  getUserById,
  updateSheetForOwner,
} from "@/lib/local-store";
import { createDefaultSheet, MagiSheet, PATH_DEFAULTS, sanitizeSheet } from "@/lib/magi-data";

export async function GET(
  _req: Request,
  context: { params: Promise<{ ownerId: string }> }
) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const { ownerId } = await context.params;
  if (user.role !== "admin" && user.id !== ownerId) {
    return NextResponse.json(
      { error: "Você não tem permissão para ver a ficha de outro jogador." },
      { status: 403 }
    );
  }

  const owner = await getUserById(ownerId);
  if (!owner) {
    return NextResponse.json(
      { error: "Jogador não encontrado." },
      { status: 404 }
    );
  }

  const record = await getPlayerSheet(owner.id);
  return NextResponse.json({ record });
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ ownerId: string }> }
) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const { ownerId } = await context.params;
  if (user.role !== "admin" && user.id !== ownerId) {
    return NextResponse.json(
      { error: "Você não tem permissão para criar a ficha de outro jogador." },
      { status: 403 }
    );
  }

  const owner = await getUserById(ownerId);
  if (!owner) {
    return NextResponse.json(
      { error: "Jogador não encontrado." },
      { status: 404 }
    );
  }

  const record = await getOrCreatePlayerSheet(owner.id, owner.email);
  return NextResponse.json({ record });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ ownerId: string }> }
) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const { ownerId } = await context.params;
  if (user.role !== "admin" && user.id !== ownerId) {
    return NextResponse.json(
      { error: "Você não tem permissão para editar a ficha de outro jogador." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    sheet?: unknown;
  } | null;

  if (!body || !body.sheet || typeof body.sheet !== "object") {
    return NextResponse.json(
      { error: "Corpo inválido: envie { sheet }." },
      { status: 400 }
    );
  }

  try {
    const record = await updateSheetForOwner(ownerId, user.email, (existingRec) => {
      if (user.role === "admin") {
        return body.sheet;
      }

      const base = existingRec?.sheet ?? createDefaultSheet();
      const incoming = sanitizeSheet(body.sheet);

      if (base.status !== "draft") {
        const canRequestEdit =
          base.status === "submitted" && incoming.status === "edit_requested";

        const merged: MagiSheet = {
          ...base,
          identity: {
            ...base.identity,
            avatarUrl: incoming.identity.avatarUrl,
          },
          healthDamage: incoming.healthDamage,
          willpowerTemp: incoming.willpowerTemp,
          magoi: {
            ...base.magoi,
            boxes: incoming.magoi.boxes,
          },
          bonds: incoming.bonds,
          inventory: incoming.inventory,
          upgrades: base.upgrades,
          rukh: base.rukh,
          willpowerPerm: base.willpowerPerm,
          lastUpgrade: base.lastUpgrade,
          status: canRequestEdit ? "edit_requested" : base.status,
          editRequestedAt: canRequestEdit
            ? new Date().toISOString()
            : base.editRequestedAt,
        };
        return merged;
      }

      const nextStatus = incoming.status === "submitted" ? "submitted" : "draft";
      const clampedAttributes: Record<string, number> = {};
      for (const [k, v] of Object.entries(incoming.attributes)) {
        clampedAttributes[k] = Math.max(1, Math.min(base.upgrades.attrMax, v));
      }
      const clampedAbilities: Record<string, number> = {};
      for (const [k, v] of Object.entries(incoming.abilities)) {
        clampedAbilities[k] = Math.max(0, Math.min(base.upgrades.abilMax, v));
      }
      const allowedMagoiMax = base.magoi.maxOverridden
        ? base.magoi.max
        : PATH_DEFAULTS[incoming.identity.caminho];
      return {
        ...incoming,
        attributes: clampedAttributes,
        abilities: clampedAbilities,
        magoi: {
          max: allowedMagoiMax,
          maxOverridden: base.magoi.maxOverridden,
          boxes: incoming.magoi.boxes,
          perTurn: base.magoi.perTurn,
        },
        upgrades: base.upgrades,
        rukh: base.rukh,
        willpowerPerm: base.willpowerPerm,
        lastUpgrade: base.lastUpgrade,
        status: nextStatus,
        completed: nextStatus === "submitted",
        editRequestedAt: null,
      };
    });
    return NextResponse.json({ record });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Erro ao salvar a ficha.";
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ ownerId: string }> }
) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Apenas o Mestre (ADM) pode deletar fichas." },
      { status: 403 }
    );
  }

  const { ownerId } = await context.params;
  await deleteSheetForOwner(ownerId);
  return NextResponse.json({ ok: true, ownerId });
}
