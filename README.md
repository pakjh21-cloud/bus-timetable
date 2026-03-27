# 대전 시내버스 시간표 챗봇

대전 시내버스 시간표 XLS 파일을 기반으로 노선 정보와 시간표를 조회하고, 자연어 질문까지 테스트할 수 있는 Next.js 프로젝트입니다.

카카오톡 연동은 제외하고, 그 이전 단계까지 독립적으로 검증할 수 있도록 구성했습니다.

## 현재 구현 범위

- `public/bus_timetable.xls` 기반 시간표 파싱
- `/api/bus` 노선 조회 API
- `/api/chat` 자연어 질문 API
- 웹 테스트 화면
- PRD 문서 저장: `docs/prd.md`

## 실행 방법

```bash
npm run dev
```

브라우저에서 [http://localhost:3030](http://localhost:3030) 을 열어 화면을 확인할 수 있습니다.

## 파일 위치

- 원본 시간표 파일: `public/bus_timetable.xls`
- PRD 문서: `docs/prd.md`

## API 예시

### 노선 조회

```bash
GET /api/bus?route=705
GET /api/bus?q=705
```

### 자연어 질문

```bash
POST /api/chat
Content-Type: application/json

{
  "message": "705번 첫차 알려줘"
}
```

## 참고

- `OPENAI_API_KEY`가 있으면 의도 분석에 OpenAI를 시도합니다.
- 키가 없거나 실패하면 정규식 기반 분석으로 동작합니다.
