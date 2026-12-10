import { spawn } from 'node:child_process';

const PORT = 3011;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitReady() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`${BASE}/`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Server không khởi động kịp');
}

async function main() {
  const srv = spawn('npx', ['next', 'start', '-p', String(PORT)], {
    env: { ...process.env, ZALO_DRY_RUN: '1' },
    stdio: 'ignore',
    shell: true,
  });

  try {
    await waitReady();
    console.log('1. Server đã sẵn sàng trên cổng', PORT);

    // Verify code 246810
    const vRes = await fetch(`${BASE}/api/auth/verify-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: '246810' }),
    });
    const vJson = await vRes.json();
    if (!vRes.ok) throw new Error('Verify code thất bại: ' + JSON.stringify(vJson));
    const ut = vJson.members.find((m) => m.display_name === 'Út');
    const ba = vJson.members.find((m) => m.display_name === 'Ba');
    if (!ut || !ba) throw new Error('Thiếu thành viên Út hoặc Ba');

    // Select Út
    const sRes = await fetch(`${BASE}/api/auth/select-member`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stepToken: vJson.stepToken, memberId: ut.id }),
    });
    const setCookie = sRes.headers.get('set-cookie');
    const cookieHeader = setCookie.split(';')[0];

    // Check /api/hom-nay as Út
    const hnRes = await fetch(`${BASE}/api/hom-nay`, {
      headers: { Cookie: cookieHeader },
    });
    const hn = await hnRes.json();
    console.log('2. Hôm nay (Út):', hn.today.solar_display, '| Âm:', `${hn.today.lunar_day}/${hn.today.lunar_month}`, hn.today.can_chi_year);
    console.log('   Lời chúc cho Út (loại):', hn.greeting?.kind);
    if (hn.greeting?.kind === 'yeu_thuong' || hn.greeting?.kind === 'ky_niem_cuoi') {
      throw new Error('LỖI: Út thấy lời chúc yeu_thuong!');
    }

    // Check /api/nguoi-quen as Út
    const nqRes = await fetch(`${BASE}/api/nguoi-quen`, {
      headers: { Cookie: cookieHeader },
    });
    const nq = await nqRes.json();
    const names = nq.contacts.map((c) => c.display_name);
    console.log('3. Người quen Út thấy:', names);
    if (names.some((n) => n.includes('Mẫu Một') || n.includes('Mẫu Hai') || n.includes('Mẫu Ba'))) {
      throw new Error('LỖI: Út thấy người quen riêng của Ba!');
    }

    // Check /api/cron/nhac (ZALO_DRY_RUN=1)
    const cronRes = await fetch(`${BASE}/api/cron/nhac`, {
      headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
    });
    const cronJson = await cronRes.json();
    console.log('4. Cron dry-run ok:', cronJson.ok, '| Số gia đình:', cronJson.report?.length);

    // Check /api/ics/[token]
    const meRes = await fetch(`${BASE}/api/auth/me`, { headers: { Cookie: cookieHeader } });
    const meJson = await meRes.json();
    const icsToken = meJson.family.ics_token;
    const icsRes = await fetch(`${BASE}/api/ics/${icsToken}`);
    const icsText = await icsRes.text();
    console.log('5. ICS status:', icsRes.status, '| Có VCALENDAR:', icsText.includes('BEGIN:VCALENDAR'), '| Có VALARM:', icsText.includes('BEGIN:VALARM'));
    if (icsText.includes('Mẫu Một')) {
      throw new Error('LỖI: ICS chứa sự kiện riêng!');
    }

    console.log('\nSMOKE TEST END-TO-END: TẤT CẢ ĐẠT!');
  } finally {
    srv.kill();
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('SMOKE TEST LỖI:', err);
  process.exit(1);
});
