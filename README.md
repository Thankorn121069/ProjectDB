# Stockroom — ระบบจัดเก็บสินค้าไอที

ระบบจัดการสินค้าคอมพิวเตอร์ขนาดเล็ก ใช้ React + Vite สำหรับหน้าเว็บ, Node.js + Express สำหรับ API และจัดเก็บข้อมูลใน `server/data/products.json`

## เริ่มใช้งาน

ต้องติดตั้ง Node.js 18 ขึ้นไป จากนั้นเปิด terminal ที่โฟลเดอร์โปรเจกต์:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```

- หน้าเว็บ: http://localhost:5173
- API: http://localhost:3001/api
- ตรวจสอบ API: http://localhost:3001/api/health

## ฟังก์ชัน

- เพิ่ม แก้ไข และลบสินค้า
- ค้นหาด้วยชื่อ รหัส หมวดหมู่ หรือตำแหน่งจัดเก็บ และกรองตามหมวดหมู่
- สรุปรายการ จำนวนคงเหลือ สินค้าใกล้หมด และมูลค่ารวม
- ตรวจสอบรหัสสินค้าซ้ำ และตรวจสอบจำนวน/ราคา
- บันทึกข้อมูลสินค้าไว้ในไฟล์ JSON บนเซิร์ฟเวอร์

สร้าง production build ด้วย `npm run build` และรันเซิร์ฟเวอร์ API ด้วย `npm run start --prefix server`
