import { NextResponse } from "next/server";

import { getRouteByQuery } from "@/lib/bus/service";
import { parseChatIntent } from "@/lib/openai/intent";
import type { BusRoute, ServiceDayKey } from "@/types/bus";

export const runtime = "nodejs";

function getServiceDayLabel(serviceDay: ServiceDayKey | null) {
  if (serviceDay === "weekday") {
    return "평일";
  }

  if (serviceDay === "saturday") {
    return "토요일";
  }

  if (serviceDay === "holiday") {
    return "휴일";
  }

  return "기본";
}

function resolveSchedule(route: BusRoute, serviceDay: ServiceDayKey | null) {
  if (serviceDay && route.schedules[serviceDay]) {
    return route.schedules[serviceDay];
  }

  return route.schedules.weekday ?? route.schedules.saturday ?? route.schedules.holiday ?? null;
}

function buildReply(route: BusRoute, serviceDay: ServiceDayKey | null, intent: string) {
  const schedule = resolveSchedule(route, serviceDay);
  const dayLabel = schedule?.label ?? getServiceDayLabel(serviceDay);

  switch (intent) {
    case "firstBus":
      return `${route.routeNumber} ${dayLabel} 첫차는 ${schedule?.firstBus ?? route.firstBus}입니다.`;
    case "lastBus":
      return `${route.routeNumber} ${dayLabel} 막차는 ${schedule?.lastBus ?? route.lastBus}입니다.`;
    case "interval":
      return `${route.routeNumber} ${dayLabel} 평균 배차 간격은 ${schedule?.averageInterval ?? route.interval}입니다.`;
    case "duration":
      return `${route.routeNumber} 노선의 편도 소요 시간은 약 ${route.duration}입니다.`;
    case "routeInfo":
      return `${route.routeNumber} 노선은 ${route.startPoint}에서 출발해 ${route.endPoint}까지 운행합니다.`;
    case "timetable":
      return `${route.routeNumber} ${dayLabel} 시간표를 확인했습니다. 첫차 ${schedule?.firstBus ?? route.firstBus}, 막차 ${schedule?.lastBus ?? route.lastBus}, 평균 간격 ${schedule?.averageInterval ?? route.interval}입니다.`;
    default:
      return `${route.routeNumber} 노선은 ${route.startPoint} -> ${route.endPoint} 구간을 운행하며, 첫차 ${route.firstBus}, 막차 ${route.lastBus}, 평균 간격 ${route.interval}입니다.`;
  }
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    message?: string;
  };

  const message = body.message?.trim();
  if (!message) {
    return NextResponse.json(
      {
        ok: false,
        message: "질문 내용을 입력해주세요.",
      },
      { status: 400 },
    );
  }

  const parsedIntent = await parseChatIntent(message);
  if (!parsedIntent.routeQuery) {
    return NextResponse.json(
      {
        ok: false,
        message: "노선 번호를 찾지 못했습니다. 예: 705번 첫차 알려줘",
      },
      { status: 400 },
    );
  }

  const { route, source } = await getRouteByQuery(parsedIntent.routeQuery);
  if (!route) {
    return NextResponse.json(
      {
        ok: false,
        message: `${parsedIntent.routeQuery} 노선을 찾지 못했습니다.`,
        sourceUpdatedAt: source.updatedAt,
      },
      { status: 404 },
    );
  }

  const schedule = resolveSchedule(route, parsedIntent.serviceDay);

  return NextResponse.json({
    ok: true,
    reply: buildReply(route, parsedIntent.serviceDay, parsedIntent.intent),
    intent: parsedIntent,
    route,
    schedule,
    sourceUpdatedAt: source.updatedAt,
  });
}
