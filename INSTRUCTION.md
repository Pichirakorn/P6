# คู่มือเริ่มต้นใช้งานโปรเจกต์ P6

คู่มือนี้อธิบายวิธีติดตั้งและรันโปรเจกต์หลังดาวน์โหลดหรือ clone จาก GitHub บน Windows โดยใช้ PowerShell

## สิ่งที่ต้องมี

- Node.js และ npm
- PostgreSQL ที่ติดตั้งและกำลังทำงานบนเครื่อง
- VS Code (หรือโปรแกรมแก้ไขข้อความ) สำหรับตั้งค่าไฟล์ `.env`

> GitHub เก็บซอร์สโค้ด แต่ไม่ได้เก็บฐานข้อมูล PostgreSQL ในเครื่องของผู้พัฒนา แต่ละคนต้องมีฐานข้อมูลของตนเอง

## 1. เปิดโฟลเดอร์โปรเจกต์

เปิด PowerShell ที่โฟลเดอร์หลักของโปรเจกต์ ซึ่งมีโฟลเดอร์ `p6-system` อยู่ข้างใน ตัวอย่าง:

```powershell
cd C:\Works\P6
```

ตรวจสอบว่ามี `p6-system\backend` และ `p6-system\frontend`

## 2. ติดตั้งและตั้งค่า Backend

เปิด Terminal แรก แล้วติดตั้งแพ็กเกจ:

```powershell
cd C:\Works\P6\p6-system\backend
npm ci
```

สร้างไฟล์ตั้งค่าส่วนตัวจากไฟล์ตัวอย่าง:

```powershell
Copy-Item .env.example .env
```

เปิด `C:\Works\P6\p6-system\backend\.env` แล้วแก้ `YOUR_POSTGRES_PASSWORD` เป็นรหัสผ่าน PostgreSQL ของเครื่อง เช่น:

```env
DATABASE_URL="postgresql://postgres:รหัสผ่านของคุณ@localhost:5432/p6_db?schema=public"
PORT=3001
FRONTEND_ORIGIN="http://localhost:3000"
```

อย่าส่งรหัสผ่านให้ผู้อื่นหรือ commit ไฟล์ `.env` ขึ้น GitHub ไฟล์นี้ถูกตั้งค่าให้ Git มองข้ามอยู่แล้ว

### สร้างฐานข้อมูลและตาราง

ถ้ายังไม่มีฐานข้อมูลชื่อ `p6_db` ให้สร้างฐานข้อมูลนี้ใน pgAdmin (เชื่อมต่อกับ PostgreSQL แล้วใช้ Query Tool):

```sql
CREATE DATABASE p6_db;
```

ถ้ามีฐานข้อมูลนี้อยู่แล้ว **ไม่ต้องสร้างซ้ำ และห้ามลบฐานข้อมูลเดิม** จากนั้นกลับมาที่ Terminal ของ backend แล้วรัน:

```powershell
npx prisma generate
npx prisma migrate status
npx prisma migrate deploy
```

`migrate deploy` ใช้ติดตั้ง migration ที่มีอยู่ในโปรเจกต์และไม่ลบข้อมูลเดิม ถ้าคำสั่งแจ้งว่า schema เป็นปัจจุบันแล้ว ก็ไม่ต้องทำอะไรเพิ่ม

## 3. เริ่ม Backend

ใน Terminal แรก (โฟลเดอร์ `backend`) รัน:

```powershell
npm run dev
```

เปิด URL ต่อไปนี้เพื่อตรวจสอบ:

- ตรวจสถานะ API: `http://localhost:3001/health`
- ดูข้อมูลสรุป Dashboard จาก API: `http://localhost:3001/api/v1/analytics/dashboard`

ปล่อย Terminal นี้ให้ทำงานอยู่

## 4. ติดตั้งและเริ่ม Frontend

เปิด Terminal ที่สอง แล้วรัน:

```powershell
cd C:\Works\P6\p6-system\frontend
npm ci
npm run dev
```

เปิดเว็บที่ `http://localhost:3000` โดยต้องเปิด Backend ค้างไว้ด้วย

## 5. สร้างข้อมูลทดสอบ

หน้าแบบสำรวจและรอบสำรวจสามารถบันทึกข้อมูลผ่านเว็บได้ เมื่อเปิดรอบแล้ว ผู้ตอบส่งคำตอบผ่านลิงก์ได้ ส่วน Dashboard, ผลสำรวจ และรายงานอ่านข้อมูลจากฐานข้อมูลโดยตรง ผลรายข้อและความเห็นจะถูกซ่อนเมื่อมีผู้ตอบน้อยกว่า 5 คน หากต้องการตรวจหรือจัดการข้อมูลระดับตาราง สามารถเปิด Prisma Studio:

```powershell
cd C:\Works\P6\p6-system\backend
npx prisma studio
```

หากสร้างข้อมูลผ่าน Prisma Studio ให้สร้างตามลำดับ โดยเลือกความสัมพันธ์กับรายการที่สร้างไว้ก่อนหน้า:

1. `Survey` — สร้างแบบสำรวจ
2. `Question` — สร้างคำถามและเลือก Survey
3. `SurveyRound` — สร้างรอบสำรวจและเลือก Survey
4. `Response` — สร้างรายการตอบและเลือก SurveyRound (หนึ่งคน/หนึ่ง submission ควรมี Response ของตัวเอง)
5. `Answer` — สร้างคำตอบและเลือก Response กับ Question

หลังบันทึกข้อมูล ให้ refresh Dashboard ในเว็บ

> **ข้อจำกัดด้านความปลอดภัย:** การยืนยันตัวตนและบทบาทยังรอข้อกำหนดที่ยืนยันแล้ว จึงเปิด API สำหรับผู้ดูแลเฉพาะโหมดพัฒนาเท่านั้น ห้ามนำ backend โหมดพัฒนาออกสู่เครือข่ายสาธารณะ; ใน `NODE_ENV=production` API ผู้ดูแลจะตอบ `503 AUTHENTICATION_NOT_CONFIGURED` จนกว่าจะเชื่อมระบบยืนยันตัวตน

## คำสั่งตรวจสอบโค้ด

Frontend:

```powershell
cd C:\Works\P6\p6-system\frontend
npm run lint
npm run build
```

Backend:

```powershell
cd C:\Works\P6\p6-system\backend
npm run typecheck
npm run build
```

## แก้ปัญหาเบื้องต้น

- **แจ้ง `P1000` หรือ authentication failed:** ตรวจชื่อผู้ใช้และรหัสผ่านใน `backend\.env`
- **แจ้ง `P1001` หรือเชื่อมต่อไม่ได้:** ตรวจว่า PostgreSQL ทำงานอยู่ และ URL ใช้ host/port ที่ถูกต้อง (ค่าเริ่มต้นคือ `localhost:5432`)
- **แจ้งว่าไม่พบฐานข้อมูล:** สร้าง `p6_db` ใน PostgreSQL ก่อนรัน migration
- **แจ้งว่า port ถูกใช้งานแล้ว:** ปิดโปรแกรมที่ใช้ port `3000` หรือ `3001` หรือเปลี่ยน port ให้ตรงกับการตั้งค่า API ใน frontend
- **Frontend ติดต่อ Backend ไม่ได้:** เปิดทั้งสอง Terminal ค้างไว้ และตรวจว่าเปิดเว็บด้วย `http://localhost:3000` ตามค่า `FRONTEND_ORIGIN`
- **ได้ `503 AUTHENTICATION_NOT_CONFIGURED`:** API ผู้ดูแลยังไม่มีระบบยืนยันตัวตน ใช้ได้เฉพาะโหมดพัฒนาและห้ามเปิดสู่สาธารณะ
- **Dashboard แสดงศูนย์หรือรายการว่าง:** ตรวจว่ามีข้อมูลในฐานข้อมูลเดียวกับ `DATABASE_URL` และสร้าง `Response` แยกสำหรับแต่ละ submission
