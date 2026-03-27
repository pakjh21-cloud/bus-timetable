"use client";

import { useMemo, useState } from "react";

import type { BusRoute, ServiceDaySchedule } from "@/types/bus";

interface BusApiResponse {
  ok: boolean;
  message?: string;
  route?: BusRoute;
  sourceUpdatedAt?: string;
}

interface ChatApiResponse {
  ok: boolean;
  message?: string;
  reply?: string;
  route?: BusRoute;
  schedule?: ServiceDaySchedule | null;
  sourceUpdatedAt?: string;
}

const sampleMessages = [
  "705번 시간표 알려줘",
  "705번 첫차 알려줘",
  "705번 막차 알려줘",
  "705번 배차 간격 알려줘",
];

function formatDateTime(value?: string) {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleString("ko-KR");
}

function ScheduleTable({ schedule }: { schedule: ServiceDaySchedule }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 pb-3 text-sm text-zinc-300">
        <span className="rounded-full bg-yellow-400/10 px-3 py-1 text-yellow-200">
          {schedule.label}
        </span>
        <span>첫차 {schedule.firstBus || "-"}</span>
        <span>막차 {schedule.lastBus || "-"}</span>
        <span>평균 간격 {schedule.averageInterval || "-"}</span>
        <span>시행일 {schedule.effectiveDate || "-"}</span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 min-w-16 bg-zinc-950 px-3 py-2 text-zinc-400">회차</th>
              {schedule.table.columns.map((column) => (
                <th key={column.key} className="whitespace-nowrap px-3 py-2 text-zinc-400">
                  <div>{column.tripNumber || "-"}</div>
                  <div className="text-zinc-200">{column.label}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {schedule.table.rows.map((row) => (
              <tr key={`${schedule.key}-${row.index}`} className="border-t border-white/5">
                <td className="sticky left-0 min-w-16 bg-zinc-950 px-3 py-2 text-zinc-400">
                  {row.index}
                </td>
                {row.values.map((value, index) => (
                  <td key={`${schedule.key}-${row.index}-${index}`} className="px-3 py-2 text-zinc-200">
                    {value || "-"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function BusPlayground() {
  const [routeQuery, setRouteQuery] = useState("705");
  const [message, setMessage] = useState("705번 시간표 알려줘");
  const [routeResult, setRouteResult] = useState<BusRoute | null>(null);
  const [chatReply, setChatReply] = useState<string>("");
  const [chatSchedule, setChatSchedule] = useState<ServiceDaySchedule | null>(null);
  const [sourceUpdatedAt, setSourceUpdatedAt] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [isLoadingChat, setIsLoadingChat] = useState(false);

  const schedules = useMemo(() => {
    if (!routeResult) {
      return [];
    }

    return [
      routeResult.schedules.weekday,
      routeResult.schedules.saturday,
      routeResult.schedules.holiday,
    ].filter((item): item is ServiceDaySchedule => Boolean(item));
  }, [routeResult]);

  async function handleRouteLookup() {
    setIsLoadingRoute(true);
    setError("");

    try {
      const response = await fetch(`/api/bus?route=${encodeURIComponent(routeQuery)}`);
      const data = (await response.json()) as BusApiResponse;

      if (!response.ok || !data.ok || !data.route) {
        setRouteResult(null);
        setError(data.message ?? "노선 정보를 불러오지 못했습니다.");
        return;
      }

      setRouteResult(data.route);
      setSourceUpdatedAt(data.sourceUpdatedAt ?? "");
    } catch {
      setError("노선 정보를 불러오는 중 오류가 발생했습니다.");
    } finally {
      setIsLoadingRoute(false);
    }
  }

  async function handleChatSubmit(nextMessage?: string) {
    const actualMessage = nextMessage ?? message;

    setIsLoadingChat(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: actualMessage,
        }),
      });

      const data = (await response.json()) as ChatApiResponse;

      if (!response.ok || !data.ok) {
        setChatReply("");
        setChatSchedule(null);
        setError(data.message ?? "챗 응답을 생성하지 못했습니다.");
        return;
      }

      setChatReply(data.reply ?? "");
      setChatSchedule(data.schedule ?? null);
      setRouteResult(data.route ?? null);
      setSourceUpdatedAt(data.sourceUpdatedAt ?? "");
    } catch {
      setError("챗 응답을 생성하는 중 오류가 발생했습니다.");
    } finally {
      setIsLoadingChat(false);
    }
  }

  return (
    <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-6 rounded-3xl border border-white/10 bg-zinc-900/80 p-6">
        <div>
          <h2 className="text-2xl font-semibold text-white">대전시 시내버스 시간표 조회</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            카카오 연동 전 단계에서 내부 API와 시간표 파싱 결과를 바로 확인할 수 있습니다.
          </p>
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-medium text-zinc-200">노선 번호 조회</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={routeQuery}
              onChange={(event) => setRouteQuery(event.target.value)}
              className="w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none transition focus:border-yellow-400"
              placeholder="예: 705"
            />
            <button
              type="button"
              onClick={handleRouteLookup}
              disabled={isLoadingRoute}
              className="rounded-2xl bg-yellow-400 px-5 py-3 font-semibold text-zinc-950 transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoadingRoute ? "조회 중..." : "노선 조회"}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-medium text-zinc-200">자연어 질문 테스트</label>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            className="min-h-28 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none transition focus:border-yellow-400"
            placeholder="예: 705번 첫차 알려줘"
          />
          <div className="flex flex-wrap gap-2">
            {sampleMessages.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setMessage(sample);
                  void handleChatSubmit(sample);
                }}
                className="rounded-full border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:border-yellow-400 hover:text-white"
              >
                {sample}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void handleChatSubmit()}
            disabled={isLoadingChat}
            className="rounded-2xl bg-white px-5 py-3 font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoadingChat ? "응답 생성 중..." : "질문 보내기"}
          </button>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-100">
            {error}
          </div>
        ) : null}

        <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 text-sm text-zinc-300">
          <p>원본 파일: `public/bus_timetable.xls`</p>
          <p className="mt-2">최근 반영 시각: {formatDateTime(sourceUpdatedAt)}</p>
        </div>

        {chatReply ? (
          <div className="rounded-2xl border border-yellow-400/30 bg-yellow-400/10 p-4">
            <p className="text-sm font-medium text-yellow-200">챗 응답</p>
            <p className="mt-2 text-sm leading-6 text-zinc-100">{chatReply}</p>
          </div>
        ) : null}

        {routeResult ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
            <p className="text-lg font-semibold text-white">{routeResult.routeNumber}</p>
            <p className="mt-2 text-sm text-zinc-300">
              {routeResult.startPoint} {"->"} {routeResult.endPoint}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-zinc-900 px-4 py-3 text-sm text-zinc-300">
                첫차 / 막차
                <div className="mt-1 text-white">
                  {routeResult.firstBus} / {routeResult.lastBus}
                </div>
              </div>
              <div className="rounded-2xl bg-zinc-900 px-4 py-3 text-sm text-zinc-300">
                평균 간격 / 소요 시간
                <div className="mt-1 text-white">
                  {routeResult.interval} / {routeResult.duration}
                </div>
              </div>
              <div className="rounded-2xl bg-zinc-900 px-4 py-3 text-sm text-zinc-300">
                운행사
                <div className="mt-1 text-white">{routeResult.company || "-"}</div>
              </div>
              <div className="rounded-2xl bg-zinc-900 px-4 py-3 text-sm text-zinc-300">
                제공 파일
                <div className="mt-1 text-white">{routeResult.sourceFileUrl}</div>
              </div>
            </div>
          </div>
        ) : null}

        {chatSchedule ? <ScheduleTable schedule={chatSchedule} /> : null}
      </div>

      <div className="space-y-4 rounded-3xl border border-white/10 bg-zinc-900/80 p-6">
        <div>
          <h2 className="text-2xl font-semibold text-white">노선 시간표 상세</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            노선을 조회하면 평일, 토요일, 휴일 기준 시간표를 이 화면에서 바로 검토할 수 있습니다.
          </p>
        </div>

        {!routeResult ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-zinc-500">
            왼쪽 패널에서 노선 조회 또는 질문 테스트를 실행해주세요.
          </div>
        ) : null}

        {routeResult && schedules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-zinc-500">
            이 노선에는 표시할 수 있는 시간표 데이터가 없습니다.
          </div>
        ) : null}

        {schedules.map((schedule) => (
          <ScheduleTable key={schedule.key} schedule={schedule} />
        ))}
      </div>
    </section>
  );
}
