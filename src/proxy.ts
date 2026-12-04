import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const user = await getSessionUser(request.headers);
  const { pathname } = request.nextUrl;
  const onLogin = pathname === "/login";

  // A la API se le llama con fetch: un 401 se maneja mejor que una redirección al HTML de /login.
  if (!user && pathname.startsWith("/api/")) return NextResponse.json({ error: "Sesión expirada" }, { status: 401 });
  if (!user && !onLogin) return NextResponse.redirect(new URL("/login", request.url));
  if (user && onLogin) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  // Todo excepto las rutas de Better Auth, los archivos estáticos, los íconos y el manifest (los pide el navegador sin sesión).
  matcher: ["/((?!api/auth|_next/static|_next/image|icon|apple-icon|manifest.webmanifest).*)"],
};
