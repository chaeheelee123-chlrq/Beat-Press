# Beat Press

영문 키를 박자에 맞춰 입력하는 리듬 타이핑 게임입니다.

## 실행

`beat press` 폴더에서 서버를 켭니다.

```
node server.js
```

브라우저에서 http://localhost:5176/beat%20press/ 를 엽니다.

## 구성

- `beat press/index.html` — 게임 화면과 기존 배경음악
- `beat press/server.js` — 페이지를 제공하고, 음악 검색 요청을 대신 보냅니다
- `beat press/catalog.js` — 작업 설정 화면의 무료 음원 검색과 재생
- `beat press/gemini.js` — 서버에서만 Gemini API를 호출합니다

작업 설정에서 제목이나 아티스트를 검색하면 Free To Use 공개 API의 곡을 재생할 수 있습니다. 이 재생은 게임의 기존 배경음악과 분리되어 있습니다.

## 키

`.env`의 `GEMINI_API_KEY`는 서버만 읽습니다. 이 파일은 Git에 포함되지 않습니다.
