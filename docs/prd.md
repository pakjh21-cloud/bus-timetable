# 대전 시내버스 시간표 챗봇 PRD

## 1. 제품 개요 (Product Overview)

**제품명:** 대전 시내버스 시간표 챗봇  
**플랫폼:** 카카오톡 챗봇 (비용 없는 방식)  
**기술 스택:** Next.js (TypeScript), OpenAI API

### 목표

대전시민들이 복잡한 엑셀 파일 다운로드 없이, 카카오톡에서 간단한 질문만으로 버스 시간표 및 노선 정보를 쉽게 확인할 수 있도록 한다.

---

## 2. 문제 정의 (Problem Statement)

현재 대전시민들은:

- 시내버스 시간표가 변경될 때마다
- 대전시내버스사업공제조합 홈페이지에서
- 엑셀 파일을 다운로드한 뒤
- 직접 노선을 검색해야 하는 불편함을 겪고 있음

이는 접근성이 낮고, 모바일 환경에서 특히 불편함이 큼

---

## 3. 목표 사용자 (Target Users)

- 대전시 거주 시민
- 대중교통 이용자 (출퇴근, 통학 등)
- 모바일 기반으로 빠르게 정보를 찾고 싶은 사용자

---

## 4. 핵심 기능 (Core Features)

### 4.1 노선별 시간표 이미지 제공

- 평일 / 토요일 / 휴일 시간표 제공
- 텍스트가 아닌 이미지 형태로 제공 (가독성 향상)

### 4.2 노선 정보 제공

- 기점(출발지)
- 종점(도착지)

### 4.3 운행 정보 제공

- 배차 간격
- 총 소요 시간
- 첫차 / 막차 시간

---

## 5. 사용자 시나리오 (User Flow)

1. 사용자가 카카오톡 챗봇에 접속
2. "705번 버스 시간표 알려줘" 입력
3. 챗봇이:
   - 시간표 이미지 제공
   - 노선 정보 제공
   - 배차 및 운행 정보 제공

---

## 6. 기능 요구사항 (Functional Requirements)

### 6.1 입력 처리

- 자연어 입력 지원 (예: "705번 언제 와?", "첫차 시간 알려줘")
- OpenAI API를 활용한 의도 분석

### 6.2 데이터 처리

- 엑셀 파일을 파싱하여 JSON으로 변환
- 노선별 데이터 구조화

### 6.3 응답 생성

- 텍스트 + 이미지 혼합 응답
- 카카오톡 메시지 형식에 맞는 출력

---

## 7. 시스템 아키텍처 (System Architecture)

```text
[User (KakaoTalk)]
        ↓
[Kakao Chatbot API]
        ↓
[Next.js API Server]
        ↓
 ├── OpenAI API (자연어 처리)
 └── Bus Data (JSON / DB)
```

---

## 8. 기술 설계 (Technical Design)

### 8.1 프론트엔드

- 없음 (카카오톡 UI 활용)

### 8.2 백엔드 (Next.js)

- API Route 기반 서버 구성
- TypeScript 사용

### 8.3 주요 API 구조

#### `/api/chat`

- 사용자 입력 수신
- OpenAI API 호출
- 의도 파악 후 데이터 조회

#### `/api/bus`

- 노선 데이터 조회
- 시간표 반환

---

## 9. 데이터 설계 (Data Design)

```ts
interface BusRoute {
  routeNumber: string;
  startPoint: string;
  endPoint: string;
  firstBus: string;
  lastBus: string;
  interval: string;
  duration: string;
  timetableImage: {
    weekday: string;
    saturday: string;
    holiday: string;
  };
}
```

---

## 10. MVP 범위 (Minimum Viable Product)

- 특정 노선 검색 기능
- 시간표 이미지 제공
- 기본 노선 정보 제공

실시간 도착 정보는 제외 (추후 확장)

---

## 11. 향후 확장 (Future Enhancements)

- 실시간 버스 도착 정보
- 정류장 기반 검색
- 위치 기반 추천
- 즐겨찾기 기능

---

## 12. 리스크 및 고려사항 (Risks & Considerations)

- 엑셀 데이터 최신화 문제
- 카카오 챗봇 무료 플랜 제한
- OpenAI API 비용 관리

---

## 13. 성공 지표 (Success Metrics)

- 일간 사용자 수 (DAU)
- 노선 검색 성공률
- 사용자 만족도
- 반복 사용률

---

## 14. 개발 로드맵 (Roadmap)

### Phase 1 (1~2주)

- 데이터 파싱 및 구조화
- 기본 API 구축

### Phase 2 (2~3주)

- OpenAI 연동
- 챗봇 응답 구현

### Phase 3 (1주)

- 카카오톡 챗봇 연동
- 테스트 및 배포

---

## 15. 샘플 코드 (Next.js + TypeScript)

```ts
// /pages/api/chat.ts
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { message } = req.body;

  // OpenAI API 호출 (의도 분석)
  const intent = "노선조회"; // 예시

  // 데이터 조회
  const busData = {
    route: "705",
    firstBus: "05:30",
    lastBus: "22:30"
  };

  return res.status(200).json({
    reply: `705번 첫차는 ${busData.firstBus}, 막차는 ${busData.lastBus}입니다.`
  });
}
```

---

## 16. 결론

이 제품은 복잡한 엑셀 기반 버스 시간표 조회 문제를 해결하고, 대전시민들에게 빠르고 직관적인 접근성을 제공하는 것을 목표로 한다.

핵심 가치는 "간편함"과 "접근성"이다.
