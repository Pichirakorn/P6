# คู่มือเพิ่มหรือแก้ไขโครงสร้างฐานข้อมูล P6

คู่มือนี้ใช้เมื่อจำเป็นต้องเพิ่มตาราง ฟิลด์ ความสัมพันธ์ หรือ enum ใน Prisma schema ของโปรเจกต์ โดยทั่วไปให้ใช้ฐานข้อมูลเดิมและสร้าง migration ใหม่ ไม่ต้องสร้างฐานข้อมูลใหม่ทุกครั้ง

## ก่อนเริ่ม

1. ตรวจสอบว่า `DATABASE_URL` ใน `p6-system\backend\.env` ชี้ไปยังฐานข้อมูลที่ต้องการแก้ไข
2. สำรองข้อมูลก่อนเปลี่ยน schema โดยเฉพาะฐานข้อมูลที่มีข้อมูลสำคัญ สามารถใช้ Backup ใน pgAdmin หรือ `pg_dump`
3. ตรวจสอบสถานะ migration:

   ```powershell
   cd C:\Works\P6\p6-system\backend
   npx prisma migrate status
   ```

   ถ้าคำสั่งแจ้งว่าต้อง reset ฐานข้อมูล ให้หยุดก่อนและตรวจสอบสาเหตุ อย่ายืนยัน reset หากยังต้องเก็บข้อมูลเดิม

## แก้ไข schema และสร้าง migration

1. แก้ไข `p6-system\backend\prisma\schema.prisma`
2. จัดรูปแบบ schema:

   ```powershell
   npx prisma format
   ```

3. สร้างและใช้ migration ใหม่ โดยตั้งชื่อให้สื่อความหมาย เช่น:

   ```powershell
   npx prisma migrate dev --name add_feedback_field
   ```

4. สร้าง Prisma Client เพื่อให้โค้ดเรียกใช้ schema ใหม่ได้:

   ```powershell
   npx prisma generate
   ```

`migrate dev` มักสร้าง Prisma Client ให้อัตโนมัติอยู่แล้ว แต่สามารถสั่ง `generate` แยกตามขั้นตอนข้างต้นได้

**อย่าใช้ชื่อ `init` ซ้ำ** ชื่อนั้นใช้กับ migration เริ่มต้นเท่านั้น ทุกการเปลี่ยนแปลงใหม่ควรมีชื่อ migration ใหม่ เช่น `add_question_category` หรือ `make_invited_count_optional`

## ระวังข้อมูลเดิม

- การเพิ่มฟิลด์ที่ไม่บังคับ เช่น `comment String?` มักไม่ต้องกำหนดค่าทันทีให้แถวเดิม
- หากเพิ่มฟิลด์ที่บังคับและตารางมีข้อมูลแล้ว ต้องวางแผนค่าเริ่มต้นหรือเติมข้อมูลก่อนบังคับให้ทุกแถวมีค่า
- การลบหรือเปลี่ยนชนิดฟิลด์ อาจทำให้ข้อมูลสูญหายหรือแปลงไม่ได้ ตรวจ SQL ที่ Prisma สร้างใน `prisma\migrations\<ชื่อ migration>\migration.sql` ก่อนยืนยัน
- ถ้าต้องเปลี่ยนชื่อฟิลด์หรือตาราง ให้ตรวจ SQL ที่สร้างอย่างละเอียด เพราะการเปลี่ยนชื่ออาจถูกตีความเป็นลบของเดิมและสร้างใหม่
- อย่าแก้ไฟล์ migration เก่าที่ถูก apply ไปแล้ว ให้สร้าง migration ใหม่เพื่อแก้ไขต่อ

## ทำงานร่วมกับทีมและ deploy

- เมื่อสร้าง migration แล้ว ให้ commit `schema.prisma`, โฟลเดอร์ migration ใหม่ และโค้ดที่เกี่ยวข้อง เพื่อให้สมาชิกทีมได้รับประวัติการเปลี่ยนแปลงครบถ้วน
- เมื่อดึง migration ใหม่มาใช้ในเครื่องพัฒนา ให้ตรวจ `DATABASE_URL` แล้วรัน `npx prisma migrate dev` เพื่อ apply migration ที่รออยู่
- สำหรับฐานข้อมูล staging/production ให้ใช้:

  ```powershell
  npx prisma migrate deploy
  ```

  ห้ามใช้ `migrate dev` กับ production
- ห้าม commit `.env`, รหัสผ่าน หรือข้อมูลลับ ส่วน `generated\prisma` ถูกสร้างใหม่ได้ด้วย `npx prisma generate`

## ตรวจหลังเปลี่ยน schema

```powershell
npx prisma migrate status
npm run typecheck
npm run build
```

ถ้าเปลี่ยนข้อมูลที่หน้า Dashboard หรือ API ใช้ ให้ตรวจและปรับ query, API response type และส่วนแสดงผลที่เกี่ยวข้องด้วย การเปลี่ยน `schema.prisma` เพียงอย่างเดียวไม่ได้เพิ่มหน้าเพิ่ม/แก้ข้อมูลในเว็บโดยอัตโนมัติ

