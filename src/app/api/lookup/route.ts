import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { normalizeBarcode } from "@/lib/barcode";
import { MusicBrainzError } from "@/lib/musicbrainz";
import { findReleasesByBarcode, type ReleaseCandidate } from "@/lib/releases";

export type LookupResponse = { barcode: string; releases: ReleaseCandidate[] } | { error: string };

/** GET /api/lookup?barcode=724384260521 → ediciones de MusicBrainz con ese código. */
export async function GET(request: NextRequest): Promise<NextResponse<LookupResponse>> {
  // El proxy ya lo revisa, pero un Route Handler no debe confiar solo en él.
  if (!(await getSessionUser(request.headers))) return NextResponse.json({ error: "Sesión expirada" }, { status: 401 });

  const barcode = normalizeBarcode(request.nextUrl.searchParams.get("barcode") ?? "");
  if (!barcode) {
    return NextResponse.json({ error: "El código debe tener 8, 12 o 13 dígitos." }, { status: 400 });
  }

  try {
    const releases = await findReleasesByBarcode(barcode);
    return NextResponse.json({ barcode, releases });
  } catch (error) {
    if (error instanceof MusicBrainzError) return NextResponse.json({ error: error.message }, { status: 502 });
    throw error;
  }
}
