# ยุทธนาวีเหล็ก

เกมเรือรบ 3D แบบ 5 ต่อ 5 เล่นในเบราว์เซอร์ มีเรือ 338 ชั้นจาก 52 ประเทศ สร้างด้วย three.js ไม่มีขั้นตอน build

เล่นออนไลน์: https://hobbypp518-source.github.io/yutthanavi-warships/ (อัปเดตเองทุกครั้งที่แก้ `site/` ใน `main`)

## เปิดเล่นในเครื่อง

```bash
npx serve site
```

ต้องต่ออินเทอร์เน็ต เพราะโหลด three.js จาก CDN

## โครงสร้าง

- `site/js/fleet.js` ข้อมูลเรือ บรรทัดละลำ
- `site/js/yard.js`, `ships.js`, `aircraft.js` สร้างโมเดลเรือและอากาศยาน
- `site/js/game.js` กติกา อาวุธ และบอต
- `site/js/fx.js`, `world.js` เอฟเฟกต์ ทะเล ท้องฟ้า และเกาะ
- `site/js/pipe.js` ขั้นตอนวาดภาพต่อเฟรม ระดับคุณภาพอัตโนมัติอยู่ใน `main.js` (`TIERS`)
- `site/js/hud.js`, `main.js`, `sound.js` หน้าจอ การควบคุม และเสียง
- `site/img/fleet.webp` รูปเรือในเมนู เรียงตามลำดับเรือในโค้ด วาดใหม่ด้วย `test/atlas.mjs` แล้ว `test/atlas.py`
- `test/` สคริปต์ทดสอบด้วย Playwright (มี path ของเครื่องที่ใช้พัฒนาอยู่ในไฟล์)
