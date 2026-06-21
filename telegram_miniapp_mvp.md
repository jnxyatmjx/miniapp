# Telegram Mini App + Cloudflare MVP 架构文档

## 1. 系统目标

实现一个最小可运行的付费查询系统：

Telegram 用户 → Mini App → Cloudflare → 内网服务 → 返回结果

并包含：
- 用户身份识别（Telegram）
- 基础查询功能
- 付费权限控制（MVP可先mock）
- 内网服务调用

---

## 2. 技术栈

### 前端
- Vite + React + TypeScript
- Telegram WebApp SDK

### 后端
- Cloudflare Pages Functions（或 Worker）
- D1（数据库）
- KV（缓存，可选）

### 内网服务
- FastAPI  HTTP API
- 查询 / AI 服务

---

## 3. 总体目录结构

showmeyyhou/
│
├── frontend/
│   ├── index.html
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   └── Pay.tsx
│   │   ├── components/
│   │   │   ├── QueryBox.tsx
│   │   │   ├── ResultBox.tsx
│   │   │   └── PayButton.tsx
│   │   └── lib/
│   │       └── telegram.ts
│
├── cloudflare/
│   ├── functions/
│   │   └── api/
│   │       ├── query.ts
│   │       ├── me.ts
│   │       ├── pay.ts
│   │       └── auth.ts
│   │
│   ├── db/
│   │   └── schema.sql
│   │
│   └── wrangler.toml
│
├── backend-service/
│   ├── main.py
│   ├── api/
│   │   └── query.py
│   └── services/
│       └── search.py
│
└── README.md

---

## 4. 前端职责

- 获取 Telegram 用户信息
- 展示输入框与结果
- 调用 /api/query
- 展示支付入口

核心：

const tg = window.Telegram.WebApp;
const user = tg.initDataUnsafe.user;
const initData = tg.initData;

---

## 5. Cloudflare API 层

职责：
- 验证 Telegram initData
- 判断是否付费
- 转发请求到内网服务

流程：

1. 接收请求
2. 校验 initData
3. 获取 telegram_id
4. 查询 D1 是否付费
5. 未付费返回 403
6. 已付费调用内网服务

---

## 6. 数据库设计（D1）

CREATE TABLE users (
  telegram_id INTEGER PRIMARY KEY,
  username TEXT,
  is_paid INTEGER DEFAULT 0,
  created_at TEXT
);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  telegram_id INTEGER,
  amount INTEGER,
  status TEXT
);

---

## 7. 内网服务

接口：

POST /query

请求：
{
  "query": "xxx"
}

返回：
{
  "result": "查询结果"
}

功能：
- AI查询
- 数据库查询

---

## 8. Cloudflare Pages

作用：
- 托管前端
- 提供 API
- CDN 加速

---

## 9. 请求链路

Telegram用户
→ Mini App
→ Cloudflare API
→ D1验证权限
→ 内网服务
→ 返回结果

---

## 10. 安全设计

必须：
- 校验 Telegram initData
- 不信任前端 user_id
- 内网服务不可公网暴露
- 所有权限在后端判断

---

## 11. MVP最小功能

必须实现：
- Telegram用户识别
- 输入查询
- API调用
- 付费判断（可mock）
- 内网返回结果
