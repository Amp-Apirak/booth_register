# Deploy ขึ้น Production

ระบบเปิดทุกอย่างผ่าน **โดเมนเดียว** (`https://<DOMAIN>`)

```
https://<DOMAIN>
   ├─ /api/*, /socket.io/*  →  server (Express + Socket.io :3005)  →  PostgreSQL 15
   └─ /* อื่นๆ               →  client (Next.js :3000)
```

ดังนั้น `NEXT_PUBLIC_API_URL=https://<DOMAIN>` และ `CORS_ORIGIN=https://<DOMAIN>` ไม่ต้องมีซับโดเมน `api.` แยก

ก่อนเริ่ม: ตั้ง DNS **A record** ของ `<DOMAIN>` และ `www.<DOMAIN>` ให้ชี้ไป IP ของเครื่อง server

## ทางเลือก 1 — เครื่องธรรมดา มี Docker (ง่ายสุด)

ใช้ได้เมื่อพอร์ต 80/443 ของเครื่องว่าง (Caddy ขอ HTTPS ให้เอง)

```bash
git clone -b Dev https://github.com/Amp-Apirak/booth_register.git
cd booth_register/deploy/docker
cp .env.example .env          # แก้ DOMAIN, DB_PASSWORD, JWT_SECRET, DEFAULT_ADMIN_PASSWORD, DEFAULT_STAFF_PASSWORD
docker compose -f docker-compose.prod.yml up -d --build
```
*(หากตั้งค่า `DEFAULT_ADMIN_PASSWORD` และ `DEFAULT_STAFF_PASSWORD` ใน `.env` แล้ว ระบบจะสร้างบัญชีหลัก `admin` และ `User` ให้อัตโนมัติตอนเปิดเครื่อง และจะไม่ถูกลบเมื่อกดรีเซ็ตทั้งระบบ)*

อัปเดตโค้ด: `git pull && docker compose -f docker-compose.prod.yml up -d --build`
สำรองข้อมูล: `docker compose -f docker-compose.prod.yml exec database pg_dump -U event_admin booth_register_db | gzip > backup_$(date +%F).sql.gz`

## ทางเลือก 2 — k3s + Istio Gateway (เครื่อง srv1530414)

พอร์ต 80/443 ถูก Istio ใช้อยู่ จึง**ห้ามลง Nginx/Caddy เพิ่ม** ใช้สคริปต์นี้แทน:

```bash
cd /usr/app/booth_register && git pull
DOMAIN=event-bbk.com DEFAULT_ADMIN_PASSWORD='<รหัสผ่าน_admin>' DEFAULT_STAFF_PASSWORD='<รหัสผ่าน_User>' ./deploy/k8s/deploy.sh
```
*(หรือหากสร้าง secret `booth-server-env` ไว้แล้ว สามารถเพิ่ม/แก้ไข `DEFAULT_ADMIN_PASSWORD` และ `DEFAULT_STAFF_PASSWORD` ด้วย `kubectl -n booth edit secret booth-server-env` แล้ว `kubectl -n booth rollout restart deploy/booth-server`)*

สคริปต์ทำ: build image ด้วย podman → import เข้า k3s (ไม่ใช้ registry) → สร้าง namespace `booth`, secret (สุ่มรหัสให้ครั้งแรกครั้งเดียว), เพิ่ม listener `event-bbk.com` ใน Gateway `ingressgateway` → ออก SSL (Let's Encrypt) → deploy → รอจนพร้อม · รันซ้ำเพื่ออัปเดตได้ ข้อมูลไม่หาย

| ไฟล์ใน `deploy/k8s/` | คืออะไร |
|---|---|
| `postgres.yaml` | PostgreSQL 15 + PVC 5Gi (schema/seed รันครั้งแรกเท่านั้น) |
| `server.yaml` / `client.yaml` | API และเว็บ (replicas 1 — Socket.io เก็บ state ใน memory) |
| `route.yaml` | แยก path → server/client, http→https, www→โดเมนหลัก |
| `tls.yaml` | Issuer + Certificate ของโดเมนนี้ |
| `backup.yaml` | `pg_dump` ทุกวัน 02:00 เก็บ 14 วัน ใน PVC `booth-backups` |

คำสั่งที่ใช้บ่อย:
```bash
kubectl -n booth get pods                                   # สถานะ
kubectl -n booth logs deploy/booth-server -f                # log API
kubectl -n istio-system get certificate booth-tls           # SSL พร้อมหรือยัง (READY=True)
kubectl -n booth edit secret booth-server-env               # เพิ่ม SMTP_* แล้ว…
kubectl -n booth rollout restart deploy/booth-server        # …restart
kubectl -n booth create job --from=cronjob/booth-db-backup backup-now   # สำรองทันที
```

## อัปเดตเวอร์ชันและการเปลี่ยนแปลงฐานข้อมูล

- `database/schema.sql` + `seed.sql` รัน **ครั้งแรกที่สร้าง volume เท่านั้น** · ตาราง/คอลัมน์ที่เพิ่มภายหลังถูกสร้างโดย server ตอนเปิด (`initTable()` ในแต่ละ repository) จึง **ไม่ต้องรัน SQL เอง**
- ทั้ง 2 ทางเลือก restart server ให้เองเมื่ออัปเดต (ทางเลือก 1 `up -d --build` สร้าง container ใหม่ · ทางเลือก 2 image tag = git commit จึง rollout ใหม่ทุกครั้ง)
- ตรวจหลังอัปเดต: `kubectl -n booth logs deploy/booth-server | head -40` (หรือ `docker compose … logs server`) ต้องไม่มี error ตอน init
- ลืมรหัสผ่านเจ้าหน้าที่: รันคำสั่ง `create-admin.js` ด้านบนด้วย username เดิม = ตั้งรหัสใหม่ (บัญชีเดิม, ข้อมูลไม่หาย)

| รอบ | สิ่งที่ server เพิ่มให้เอง | หลังอัปเดตให้ทำ |
|---|---|---|
| 2026-12-19 | คอลัมน์ `participants.custom_fields` (JSONB), settings ธีม/หน้าลงทะเบียน/ขนาดโลโก้, ระบบบัญชีหลักป้องกันการลบ (`admin` และ `User`) + หน้าจัดการบัญชีใน `/settings?tab=backup` + ปุ่มเปลี่ยนรหัสผ่าน | เพิ่ม `DEFAULT_ADMIN_PASSWORD` และ `DEFAULT_STAFF_PASSWORD` (ยาว 8+ ตัวอักษร) ใน `.env` หรือ `booth-server-env` secret แล้ว restart server · บัญชี `admin` และ `User` จะถูกสร้างและคืนค่ารหัสตั้งต้นให้อัตโนมัติเมื่อกดรีเซ็ตทั้งระบบ |
| 2026-09-26 (รอบ 3) | ไม่มีตาราง/คอลัมน์ใหม่ · endpoint `GET /events/:id/reset-summary`, `POST /events/:id/reset` (Admin) | เปิด `/settings?tab=backup` ตรวจว่าจำนวนข้อมูลแต่ละหมวดตรง · **ก่อนกดรีเซ็ตบน production ให้สำรองทันที** `kubectl -n booth create job --from=cronjob/booth-db-backup backup-now` (หรือ `pg_dump` ด้านบน) เพราะรีเซ็ตแล้วกู้จากหน้าเว็บไม่ได้ |
| 2026-09-26 | คอลัมน์ `checkins.scanned_by` เริ่มถูกบันทึก (มีอยู่แล้วใน schema) · env `TRUST_PROXY=1` (อยู่ใน `server.yaml` / `docker-compose.prod.yml` แล้ว) | ตั้ง role บัญชี: ผู้ที่ต้องตั้งค่าระบบ = Admin, เจ้าหน้าที่หน้างาน = Staff (`create-admin.js`) · ทดสอบลงทะเบียนแล้วตรวจอีเมลตั๋วว่าเป็นชื่อ/วัน/สถานที่ของงานจริง |
| 2026-09-25 | ตาราง `organization_types` (+ 6 ประเภทเริ่มต้น), คอลัมน์ `organization_type_id`, `organization_type_other` ใน `participants` | เปิด `/settings?tab=organizations` ตรวจรายการประเภทองค์กร · ผู้ลงทะเบียนเดิมเป็น "ไม่ระบุ" (เลือกแทนได้ในแดชบอร์ด) · ช่องประเภทองค์กรในหน้าลงทะเบียนกลายเป็นช่องบังคับ |

หมายเหตุ: ค่า CPU request ตั้งไว้ต่ำ (10m) เพราะเครื่องนี้ยอดจอง CPU รวมเกือบเต็ม · ถ้าในอนาคตมีการรัน Ansible role `infra/mesh` ที่สร้าง Gateway ใหม่ทับ ให้รัน `deploy.sh` ซ้ำเพื่อเติม listener กลับ
