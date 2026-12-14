# Wangbill — บันทึกงานค้างไว้ทำต่อที่บ้าน

## 1. สถานะปัจจุบัน (สิ่งที่ทำเสร็จแล้ว)

- **RawBlock UI Redesign + `localStorage`** *(merge ลง `main` ที่ `cf15f2e` และ deploy บน Vercel แล้ว)*
  - รีดีไซน์ทั้งแอปตาม `design.md` (RawBlock: `Archivo Black` / `Work Sans` / `Space Mono` + `Noto Sans Thai`, `0px` radius ยกเว้นปุ่ม radio, ไม่มีเงา, ขอบดำ `3px`/`5px`, ไม่มีไอคอนตกแต่ง)
  - ลบระบบ Login / Supabase ออกทั้งหมด เก็บข้อมูลในเบราว์เซอร์ภายใต้คีย์ `wangbill:subscriptions:v1`
- **เชื่อม Google Calendar API v3 ฝั่งเบราว์เซอร์** *(เขียนโค้ด + ผ่าน test/lint/build แล้ว — **ยังไม่ได้ commit/push**)*
  - `src/lib/google-calendar.ts`:
    - ใช้ Google Identity Services (OAuth 2.0 Token Model) ด้วย scope `https://www.googleapis.com/auth/calendar.app.created` (เข้าถึงเฉพาะปฏิทินย่อยชื่อ `"Wangbill"` ที่แอปสร้างเอง ไม่ยุ่งกับปฏิทินส่วนตัวอื่น)
    - ซิงก์แบบเทียบรายการจริง: **เพิ่ม** รายการใหม่ (`POST`), **อัปเดต** เฉพาะรายการที่เปลี่ยน (`PUT`), **ลบ** รายการที่ถูกลบในแอป (`DELETE`), และสร้างปฏิทินใหม่ให้อัตโนมัติถ้าปฏิทินเดิมถูกลบ
    - ใช้ `RRULE` เดียวกับ `.ics` (รองรับวันสิ้นเดือน `BYSETPOS=-1` และ 29 ก.พ.) พร้อมแจ้งเตือน popup ล่วงหน้า 1 วัน เวลา `09:00` (`minutes: 900`)
    - เก็บเฉพาะ metadata (`calendarId`, `lastSyncedAt`, `clientId`) ใน `localStorage` (`wangbill:gcal:v1`) ส่วน access token เก็บในหน่วยความจำชั่วคราวเท่านั้น
  - `src/lib/google-calendar.test.ts`: ยูนิตเทสต์ 8 เคส (ผ่านทั้งหมด 68/68 tests)
  - `src/components/GoogleCalendarSync.tsx` + `src/components/Dashboard.tsx`: การ์ด **Google Calendar** ตามดีไซน์ RawBlock พร้อมปุ่มซิงก์, หน้าต่างตั้งค่า Client ID ในตัว, และปุ่มสำรองดาวน์โหลด `.ics`
  - `README.md` และ `.env.example`

---

## 2. สิ่งที่ต้องทำต่อที่บ้าน (Checklist)

### ขั้นที่ 1: รันโปรเจกต์ในเครื่อง
```bash
npm install
npm run dev
```
เปิดที่ `http://localhost:3000`

### ขั้นที่ 2: ตั้งค่า Google Cloud Console (ทำครั้งเดียว)
- [ ] เข้า [Google Cloud Console](https://console.cloud.google.com/) แล้วสร้างหรือเลือก Project
- [ ] เปิดใช้งาน **Google Calendar API** ที่ [API Library](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com)
- [ ] ตั้งค่า **OAuth consent screen** (เลือก **External**):
  - กรอกชื่อแอป (`Wangbill`) และอีเมล
  - เพิ่ม scope: `https://www.googleapis.com/auth/calendar.app.created`
  - หากยังอยู่ในโหมด **Testing** ให้เพิ่มอีเมล Google ของตัวเองใน **Test users** (ไม่งั้นจะขึ้น Error 403 `access_denied`)
- [ ] ไปที่ [APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials) → **Create Credentials → OAuth client ID**
  - Application type: **Web application**
  - **Authorized JavaScript origins**: ใส่ทั้ง 2 ค่า
    - `http://localhost:3000`
    - URL จริงของ Vercel (เช่น `https://wangbill.vercel.app`)
  - กด Create แล้วคัดลอก **Client ID** (ลงท้ายด้วย `.apps.googleusercontent.com`)

### ขั้นที่ 3: ใส่ Client ID เพื่อทดสอบ
เลือกทำแบบใดแบบหนึ่ง (หรือทั้งสองแบบ):
- [ ] **แบบเร็ว (ในหน้าเว็บเลย)**: เปิด `http://localhost:3000` → กดปุ่ม **ตั้งค่า Google Calendar** → วาง Client ID แล้วกด **บันทึก**
- [ ] **แบบถาวร (ผ่าน Environment Variable)**:
  - ในเครื่อง: สร้าง `.env.local` แล้วใส่
    ```env
    NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
    ```
  - บน Vercel: ไปที่ **Project Settings → Environment Variables** แล้วเพิ่ม `NEXT_PUBLIC_GOOGLE_CLIENT_ID`

### ขั้นที่ 4: ทดสอบการซิงก์จริง
- [ ] เพิ่มรายการสมาชิกใน Wangbill (เช่น Netflix 419 บาท รายเดือน)
- [ ] กด **ซิงก์ Google Calendar** → ล็อกอิน Google และกดอนุญาต
- [ ] เปิด [Google Calendar](https://calendar.google.com/) ตรวจดูว่ามีปฏิทินย่อยชื่อ **`Wangbill`** และมีนัด `ตัดเงิน Netflix ฿419.00` แบบเกิดซ้ำพร้อมแจ้งเตือนล่วงหน้า 1 วัน เวลา 09:00
- [ ] ลอง **แก้ไขราคา** และ **ลบรายการ** ใน Wangbill แล้วกด **ซิงก์ Google Calendar** อีกครั้ง ตรวจว่าใน Google Calendar อัปเดตและลบตามจริง

### ขั้นที่ 5: ตรวจสอบ, Push และ Deploy
```bash
npm test
npm run lint
npm run build
```
- [ ] สร้าง branch ใหม่ (เช่น `feat/google-calendar-sync`), commit, push และเปิด PR ลง `main` เพื่อให้ Vercel redeploy อัตโนมัติ

---

## 3. ไฟล์ที่แก้ไข/เพิ่มไว้ในรอบนี้ (ยังไม่ได้ commit)

- `src/lib/google-calendar.ts`
- `src/lib/google-calendar.test.ts`
- `src/components/GoogleCalendarSync.tsx`
- `src/components/Dashboard.tsx`
- `README.md`
- `.env.example` *(ถูก ignore โดย `.gitignore`)*
- `TODO.md` *(ไฟล์นี้)*
