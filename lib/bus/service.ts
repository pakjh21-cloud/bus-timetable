import { parseBusWorkbook } from "@/lib/bus/parser";
import { getBusTimetableSource } from "@/lib/bus/source";
import type { BusRoute, BusRouteSummary } from "@/types/bus";

let routeCache:
  | {
      mtimeMs: number;
      routes: BusRoute[];
    }
  | undefined;

function normalizeQuery(value: string) {
  return value.toLowerCase().replace(/\s+/g, "").replace(/\r?\n/g, "").replace(/번/g, "");
}

function buildRouteTokens(routeNumber: string) {
  const compact = routeNumber.replace(/\s+/g, "").replace(/\r?\n/g, "");
  const digitGroups = compact.match(/[a-z]*\d+/gi) ?? [];

  return new Set(
    [compact, normalizeQuery(compact), ...digitGroups, ...digitGroups.map((item) => normalizeQuery(item))]
      .map((item) => item.trim())
      .filter(Boolean),
  );
}

async function loadRoutes() {
  const source = await getBusTimetableSource();

  if (routeCache && routeCache.mtimeMs === source.mtimeMs) {
    return {
      routes: routeCache.routes,
      source,
    };
  }

  const routes = await parseBusWorkbook(source.absolutePath, source.publicUrl, source.updatedAt);

  routeCache = {
    mtimeMs: source.mtimeMs,
    routes,
  };

  return {
    routes,
    source,
  };
}

export async function getAllRoutes() {
  return loadRoutes();
}

export async function getRouteSummaries() {
  const { routes, source } = await loadRoutes();

  const summaries: BusRouteSummary[] = routes.map((route) => ({
    routeNumber: route.routeNumber,
    startPoint: route.startPoint,
    endPoint: route.endPoint,
    firstBus: route.firstBus,
    lastBus: route.lastBus,
    interval: route.interval,
    availableServiceDays: route.availableServiceDays,
  }));

  return {
    routes: summaries,
    source,
  };
}

export async function searchRoutes(query: string) {
  const normalizedQuery = normalizeQuery(query);
  const { routes, source } = await loadRoutes();

  const matchedRoutes = routes.filter((route) => {
    const tokens = buildRouteTokens(route.routeNumber);
    if (tokens.has(normalizedQuery)) {
      return true;
    }

    return Array.from(tokens).some((token) => token.includes(normalizedQuery));
  });

  return {
    routes: matchedRoutes,
    source,
  };
}

export async function getRouteByQuery(query: string) {
  const normalizedQuery = normalizeQuery(query);
  const { routes, source } = await loadRoutes();

  const exactMatch = routes.find((route) => buildRouteTokens(route.routeNumber).has(normalizedQuery));
  if (exactMatch) {
    return {
      route: exactMatch,
      source,
    };
  }

  const partialMatch = routes.find((route) =>
    Array.from(buildRouteTokens(route.routeNumber)).some((token) => token.includes(normalizedQuery)),
  );

  return {
    route: partialMatch ?? null,
    source,
  };
}
