# Thai World Adventures

## Run locally
1. Install Node.js 20.19+ or 22.12+.
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env`.
4. Add the Supabase Project URL and publishable/anon key to `.env`.
5. Run `npm run dev`.

## Online multiplayer setup (required once)
This project uses Supabase Anonymous Auth, Realtime Presence/Broadcast and a private per-player cloud save.

1. Create a **new Supabase project for Thai World Adventures**. Do not reuse a database that contains unrelated private data.
2. In Supabase Dashboard, open **Authentication → Sign In / Providers** and enable **Anonymous Sign-Ins**.
3. Open **SQL Editor**, paste and run `supabase-setup.sql`.
4. Open **Project Settings → API**. Copy the Project URL and the publishable key (or legacy anon key) into `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Restart Vite after editing `.env`.
6. Deploy the same two environment variables in Vercel → Project Settings → Environment Variables, then redeploy.

The browser key is intended to be public. Never put a `service_role` key in `.env` or frontend code.

## What is online
- Players join the same `thai-world-town-main` realtime room.
- Presence updates the online roster and removes players when their connection leaves.
- Player names, character appearance, movement and gestures are broadcast to other players.
- The town chat is realtime.
- Character profile and completed-place progress are saved to each anonymous Supabase account in `game_profiles`.

If Supabase is not configured, the game remains playable locally and shows `ยังไม่ตั้งค่าออนไลน์`. It does not pretend that local mode is multiplayer.

## Mobile controls
- Drag the on-screen joystick to move.
- Use the action buttons to open phrases, gestures and learning activities.
- The game layout adapts to portrait and landscape screens.


## อัปเดตชุดปรับปรุง Multiplayer และเมือง

- แสดง Remote Avatar ของผู้เล่นอื่นในฉาก 3D พร้อมชื่อเหนือศีรษะ
- ซิงก์ตำแหน่งและทิศทางการหันหน้า
- เมื่อผู้เล่นใหม่เข้ามา จะส่งคำขอตำแหน่งล่าสุดให้ผู้เล่นที่อยู่ในเมืองตอบกลับ
- แยกตำแหน่งเริ่มต้นของผู้เล่นแต่ละคน ลดโอกาสเกิดตัวละครซ้อนกัน
- ปิดการควบคุมเดิน/ปุ่ม F/G ขณะเปิดหน้าต่างแชต
- แชตรองรับ Enter เพื่อส่ง และ Shift+Enter เพื่อขึ้นบรรทัดใหม่
- ซ่อนแผงคำแนะนำปุ่มและจอยสติ๊กระหว่างเปิดแชต
- เพิ่มป้ายคำศัพท์รอบเมือง พร้อมคำแปลภาษาอังกฤษ และเพิ่มจุดดอกไม้ตกแต่ง
- ปรับแชตให้เหมาะกับหน้าจอมือถือและคีย์บอร์ดเสมือน

หมายเหตุ: ต้องตั้งค่า `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` ใน `.env` สำหรับเครื่องพัฒนา และตั้งค่าตัวแปรเดียวกันใน Vercel ก่อน Deploy เว็บไซต์จริง
