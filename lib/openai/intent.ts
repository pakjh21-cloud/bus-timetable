import type { ChatIntent, ParsedChatIntent, ServiceDayKey } from "@/types/bus";

const KEYWORDS = {
  weekday: "\uD3C9\uC77C",
  saturday: "\uD1A0\uC694\uC77C",
  holiday: "\uD734\uC77C",
  publicHoliday: "\uACF5\uD734\uC77C",
  firstBus: "\uCCAB\uCC28",
  lastBus: "\uB9C9\uCC28",
  interval: "\uBC30\uCC28",
  gap: "\uAC04\uACA9",
  duration: "\uC18C\uC694",
  minutes: "\uBA87 \uBD84",
  startPoint: "\uAE30\uC810",
  endPoint: "\uC885\uC810",
  routeInfo: "\uB178\uC120",
  timetable: "\uC2DC\uAC04\uD45C",
  whenArrives: "\uC5B8\uC81C \uC640",
  routeSuffix: "\uBC88",
} as const;

function detectServiceDay(message: string): ServiceDayKey | null {
  if (message.includes(KEYWORDS.weekday)) {
    return "weekday";
  }

  if (message.includes(KEYWORDS.saturday)) {
    return "saturday";
  }

  if (message.includes(KEYWORDS.holiday) || message.includes(KEYWORDS.publicHoliday)) {
    return "holiday";
  }

  return null;
}

function detectIntent(message: string): ChatIntent {
  if (message.includes(KEYWORDS.firstBus)) {
    return "firstBus";
  }

  if (message.includes(KEYWORDS.lastBus)) {
    return "lastBus";
  }

  if (message.includes(KEYWORDS.interval) || message.includes(KEYWORDS.gap)) {
    return "interval";
  }

  if (message.includes(KEYWORDS.duration) || message.includes(KEYWORDS.minutes)) {
    return "duration";
  }

  if (
    message.includes(KEYWORDS.startPoint) ||
    message.includes(KEYWORDS.endPoint) ||
    message.includes(KEYWORDS.routeInfo)
  ) {
    return "routeInfo";
  }

  if (message.includes(KEYWORDS.timetable) || message.includes(KEYWORDS.whenArrives)) {
    return "timetable";
  }

  return "summary";
}

function extractRouteQuery(message: string) {
  const matched = message.match(
    new RegExp(`([A-Za-z]*\\d+(?:-\\d+)?)\\s*${KEYWORDS.routeSuffix}?`),
  );
  return matched?.[1] ?? null;
}

async function detectIntentWithOpenAI(message: string): Promise<ParsedChatIntent | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "한국어 버스 질의를 JSON으로 분류하라. intent는 timetable, firstBus, lastBus, interval, duration, routeInfo, summary 중 하나다. serviceDay는 weekday, saturday, holiday, null 중 하나다.",
        },
        {
          role: "user",
          content: `질의: ${message}\nJSON만 응답: {"routeQuery": string|null, "intent": string, "serviceDay": string|null}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    output_text?: string;
  };

  if (!data.output_text) {
    return null;
  }

  try {
    const parsed = JSON.parse(data.output_text) as ParsedChatIntent;
    return parsed;
  } catch {
    return null;
  }
}

export async function parseChatIntent(message: string): Promise<ParsedChatIntent> {
  const ruleBasedResult: ParsedChatIntent = {
    routeQuery: extractRouteQuery(message),
    intent: detectIntent(message),
    serviceDay: detectServiceDay(message),
  };

  if (ruleBasedResult.routeQuery && ruleBasedResult.intent !== "summary") {
    return ruleBasedResult;
  }

  const aiResult = await detectIntentWithOpenAI(message).catch(() => null);
  if (aiResult?.intent) {
    return {
      routeQuery: aiResult.routeQuery ?? ruleBasedResult.routeQuery,
      intent: aiResult.intent ?? ruleBasedResult.intent,
      serviceDay: aiResult.serviceDay ?? ruleBasedResult.serviceDay,
    };
  }

  return ruleBasedResult;
}
