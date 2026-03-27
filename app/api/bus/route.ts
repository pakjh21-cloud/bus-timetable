import { NextResponse } from "next/server";

import { getRouteByQuery, getRouteSummaries, searchRoutes } from "@/lib/bus/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const route = searchParams.get("route");
  const query = searchParams.get("q");

  if (route) {
    const { route: matchedRoute, source } = await getRouteByQuery(route);

    if (!matchedRoute) {
      return NextResponse.json(
        {
          ok: false,
          message: "해당 노선을 찾지 못했습니다.",
          sourceUpdatedAt: source.updatedAt,
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      route: matchedRoute,
      sourceUpdatedAt: source.updatedAt,
    });
  }

  if (query) {
    const { routes, source } = await searchRoutes(query);

    return NextResponse.json({
      ok: true,
      routes,
      count: routes.length,
      sourceUpdatedAt: source.updatedAt,
    });
  }

  const { routes, source } = await getRouteSummaries();

  return NextResponse.json({
    ok: true,
    routes,
    count: routes.length,
    sourceUpdatedAt: source.updatedAt,
  });
}
