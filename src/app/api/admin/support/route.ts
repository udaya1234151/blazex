import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.support) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, status, internalNotes } = body;
    await getAdminDb()
      .collection("supportTickets")
      .doc(String(id))
      .update({
        ...(status ? { status } : {}),
        ...(internalNotes !== undefined ? { internal_notes: internalNotes } : {}),
        updated_at: new Date().toISOString(),
      });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}
