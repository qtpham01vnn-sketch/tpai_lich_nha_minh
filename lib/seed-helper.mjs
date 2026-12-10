import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { query } from './db.mjs';
import { lunarToSolar, solarToLunar, daysAfterDeath } from './amlich.mjs';
import { toIsoDate, parseIsoDate } from './lich-logic.mjs';
import { generateOccurrences, todayVnIso, addMonthsIso } from './occurrences.mjs';

export function loadJson(relPath) {
  const full = path.resolve(process.cwd(), relPath);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

export async function seedFamilyData(data, opts = {}) {
  const familyName = data.family?.name || 'Gia đình';
  const rawCode = opts.familyCode || data.family?.family_code_demo || '123456';
  const codeHash = await bcrypt.hash(String(rawCode), 10);

  // Xóa dữ liệu cũ cùng tên gia đình để script chạy lại được (idempotent)
  await query('DELETE FROM lich_nha.families WHERE name = $1', [familyName]);

  const defaultSettings = {
    ram_day: 15,
    monthly_kinds: ['mung1', 'ram', 'cuoi_thang'],
    day30_policy: 'ngay_29',
    leap_policy: 'thang_thuong',
    tien_thuong: true,
    count_death_day: true,
    reminder_offsets: [3, 1, 0],
    reminder_hour: 6,
    zalo_chat_id: null,
    festivals: ['ram_gieng', 'thanh_minh', 'doan_ngo', 'vu_lan', 'ong_tao', 'tat_nien'],
    weather: { place: 'Tân An, Đồng Nai', lat: 10.9574, lon: 106.8427 },
    greeting_receiver_member_id: null,
    wedding_event_id: null,
    wedding_date: null,
    care_alert: false,
  };

  const famRes = await query(
    `INSERT INTO lich_nha.families (name, family_code_hash, settings)
     VALUES ($1, $2, $3::jsonb) RETURNING id`,
    [familyName, codeHash, JSON.stringify(defaultSettings)]
  );
  const familyId = famRes.rows[0].id;

  // 1. Thành viên
  const memberByName = new Map();
  let receiverMemberId = null;
  let adminMemberId = null;

  for (const m of data.members || []) {
    const res = await query(
      `INSERT INTO lich_nha.members (family_id, display_name, role, big_text)
       VALUES ($1, $2, $3, $4) RETURNING id, display_name, role`,
      [familyId, m.display_name, m.role || 'member', Boolean(m.big_text)]
    );
    const row = res.rows[0];
    memberByName.set(row.display_name, row.id);
    if (m.key) memberByName.set(m.key, row.id);
    if (row.role === 'admin' && !adminMemberId) adminMemberId = row.id;
    if (row.display_name === 'Mẹ') receiverMemberId = row.id;
  }

  // 2. Gia phả (persons + relations)
  const personByKey = new Map();
  const createdEvents = [];

  for (const p of data.persons || []) {
    let birthSolar = p.birth_solar || null;
    let bld = null, blm = null, bly = null, blLeap = false;
    if (Array.isArray(p.birth_lunar)) {
      [bld, blm, bly, blLeap = false] = p.birth_lunar;
      const s = lunarToSolar(bld, blm, bly, blLeap);
      if (s && !birthSolar) birthSolar = toIsoDate(s);
    } else if (birthSolar) {
      const parsed = parseIsoDate(birthSolar);
      if (parsed) {
        const l = solarToLunar(parsed.day, parsed.month, parsed.year);
        bld = l.day; blm = l.month; bly = l.year; blLeap = l.leap;
      }
    }

    let deathSolar = p.death_solar || null;
    let dld = null, dlm = null, dly = null, dlLeap = false;
    if (Array.isArray(p.death_lunar)) {
      [dld, dlm, dly, dlLeap = false] = p.death_lunar;
      const s = lunarToSolar(dld, dlm, dly, dlLeap);
      if (s && !deathSolar) deathSolar = toIsoDate(s);
    } else if (deathSolar) {
      const parsed = parseIsoDate(deathSolar);
      if (parsed) {
        const l = solarToLunar(parsed.day, parsed.month, parsed.year);
        dld = l.day; dlm = l.month; dly = l.year; dlLeap = l.leap;
      }
    }

    const res = await query(
      `INSERT INTO lich_nha.persons (
        family_id, full_name, kin_label, gender, generation,
        birth_solar, birth_lunar_day, birth_lunar_month, birth_lunar_year, birth_lunar_leap,
        birthday_calendar, is_deceased, death_solar,
        death_lunar_day, death_lunar_month, death_lunar_year, death_lunar_leap,
        burial_place, favorite_dishes, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
      RETURNING id`,
      [
        familyId,
        p.full_name,
        p.kin_label || null,
        p.gender || null,
        p.generation ?? null,
        birthSolar,
        bld, blm, bly, blLeap,
        p.birthday_calendar || 'duong',
        Boolean(p.is_deceased),
        deathSolar,
        dld, dlm, dly, dlLeap,
        p.burial_place || null,
        p.favorite_dishes || null,
        p.notes || null,
      ]
    );
    const personId = res.rows[0].id;
    if (p.key) personByKey.set(p.key, personId);

    const labelName = p.kin_label || p.full_name;

    if (p.is_deceased && dld && dlm) {
      // Sự kiện giỗ hằng năm
      const ev = await query(
        `INSERT INTO lich_nha.events (
          family_id, kind, title, source_person_id, visibility, calendar,
          lunar_day, lunar_month, repeat, with_tien_thuong, location, color, created_by
        ) VALUES ($1,'gio',$2,$3,'ca_nha','am',$4,$5,'nam',true,$6,'#9B1C1C',$7) RETURNING id`,
        [familyId, `Giỗ ${labelName}`, personId, dld, dlm, p.burial_place || 'Tại nhà', adminMemberId]
      );
      createdEvents.push(ev.rows[0].id);

      // Mốc 7, 49, 100 ngày (nếu mất gần đây trong vòng 3 năm quanh 2026)
      if (deathSolar && dly >= 2024) {
        const deathParsed = parseIsoDate(deathSolar);
        for (const n of [7, 49, 100]) {
          const target = daysAfterDeath(deathParsed, n, true);
          await query(
            `INSERT INTO lich_nha.events (
              family_id, kind, title, source_person_id, visibility, calendar,
              base_solar, day_offset, repeat, color, created_by
            ) VALUES ($1,'moc_tang',$2,$3,'ca_nha','so_ngay',$4,$5,'mot_lan','#6B5340',$6)`,
            [familyId, `Cúng ${n} ngày ${labelName}`, personId, deathSolar, n, adminMemberId]
          );
        }
        // Giỗ đầu (+1 năm âm), giỗ hết (+2 năm âm)
        for (const [offsetYear, name] of [
          [1, `Giỗ đầu ${labelName}`],
          [2, `Giỗ hết (mãn tang) ${labelName}`],
        ]) {
          const s = lunarToSolar(dld, dlm, dly + offsetYear, false);
          if (s) {
            await query(
              `INSERT INTO lich_nha.events (
                family_id, kind, title, source_person_id, visibility, calendar,
                repeat, one_time_date, color, created_by
              ) VALUES ($1,'moc_tang',$2,$3,'ca_nha','am','mot_lan',$4,'#9B1C1C',$5)`,
              [familyId, name, personId, toIsoDate(s), adminMemberId]
            );
          }
        }
      }
    } else if (!p.is_deceased) {
      const cal = p.birthday_calendar || 'duong';
      if (cal === 'am' && bld && blm) {
        await query(
          `INSERT INTO lich_nha.events (
            family_id, kind, title, source_person_id, visibility, calendar,
            lunar_day, lunar_month, repeat, color, created_by
          ) VALUES ($1,'sinh_nhat',$2,$3,'ca_nha','am',$4,$5,'nam','#C2410C',$6)`,
          [familyId, `Sinh nhật ${labelName}`, personId, bld, blm, adminMemberId]
        );
      } else if (birthSolar) {
        const bp = parseIsoDate(birthSolar);
        if (bp) {
          await query(
            `INSERT INTO lich_nha.events (
              family_id, kind, title, source_person_id, visibility, calendar,
              solar_day, solar_month, repeat, color, created_by
            ) VALUES ($1,'sinh_nhat',$2,$3,'ca_nha','duong',$4,$5,'nam','#C2410C',$6)`,
            [familyId, `Sinh nhật ${labelName}`, personId, bp.day, bp.month, adminMemberId]
          );
        }
      }
    }
  }

  // Quan hệ gia phả
  for (const rel of data.relations || []) {
    const [aKey, bKey, type] = rel;
    const pa = personByKey.get(aKey);
    const pb = personByKey.get(bKey);
    if (pa && pb) {
      await query(
        `INSERT INTO lich_nha.relations (family_id, person_a, person_b, type)
         VALUES ($1, $2, $3, $4)`,
        [familyId, pa, pb, type]
      );
    }
  }

  // 3. Sự kiện cố định: Cúng hằng tháng & Lễ trong năm
  await query(
    `INSERT INTO lich_nha.events (
      family_id, kind, title, visibility, calendar, repeat, color, created_by
    ) VALUES ($1,'cung_thang','Cúng mùng 1, Rằm, cuối tháng','ca_nha','am','thang','#A16207',$2)`,
    [familyId, adminMemberId]
  );

  const festivals = [
    { title: 'Rằm tháng Giêng (Thượng Nguyên)', calendar: 'am', lDay: 15, lMonth: 1 },
    { title: 'Tiết Thanh Minh (Tảo mộ)', calendar: 'tiet_khi', termIndex: 1 },
    { title: 'Tết Đoan Ngọ (5/5 âm)', calendar: 'am', lDay: 5, lMonth: 5 },
    { title: 'Lễ Vu Lan (Rằm tháng 7)', calendar: 'am', lDay: 15, lMonth: 7 },
    { title: 'Cúng ông Công ông Táo (23 Chạp)', calendar: 'am', lDay: 23, lMonth: 12 },
    { title: 'Cúng Tất niên (Cuối năm)', calendar: 'am', lDay: 30, lMonth: 12 },
  ];
  for (const f of festivals) {
    await query(
      `INSERT INTO lich_nha.events (
        family_id, kind, title, visibility, calendar,
        lunar_day, lunar_month, term_index, repeat, color, created_by
      ) VALUES ($1,'le',$2,'ca_nha',$3,$4,$5,$6,'nam','#A16207',$7)`,
      [
        familyId,
        f.title,
        f.calendar,
        f.lDay ?? null,
        f.lMonth ?? null,
        f.termIndex ?? null,
        adminMemberId,
      ]
    );
  }

  // 4. Sự kiện riêng trong JSON (vd kỷ niệm cưới) & Mốc đáng nhớ
  let weddingEventId = null;
  let weddingDate = null;

  for (const ev of data.events || []) {
    const ins = await query(
      `INSERT INTO lich_nha.events (
        family_id, kind, title, visibility, owner_member_id, calendar,
        solar_day, solar_month, lunar_day, lunar_month, repeat,
        remind_offsets, color, created_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'nam',$11,'#9B1C1C',$12) RETURNING id`,
      [
        familyId,
        ev.kind || 'ky_niem',
        ev.title,
        ev.visibility || 'ca_nha',
        ev.visibility === 'rieng' ? receiverMemberId : null,
        ev.calendar || 'duong',
        ev.solar_day ?? null,
        ev.solar_month ?? null,
        ev.lunar_day ?? null,
        ev.lunar_month ?? null,
        ev.remind_offsets || [3, 1, 0],
        adminMemberId,
      ]
    );
    if (ev.is_wedding) {
      weddingEventId = ins.rows[0].id;
      if (ev.base_year && ev.solar_month && ev.solar_day) {
        weddingDate = `${ev.base_year}-${String(ev.solar_month).padStart(2, '0')}-${String(ev.solar_day).padStart(2, '0')}`;
      }
    }
  }

  for (const moc of data.moc_dang_nho || []) {
    await query(
      `INSERT INTO lich_nha.events (
        family_id, kind, title, visibility, calendar,
        repeat, one_time_date, color, created_by
      ) VALUES ($1,'ky_niem',$2,'ca_nha','duong','mot_lan',$3,'#A16207',$4)`,
      [familyId, moc.noi_dung, moc.ngay, adminMemberId]
    );
  }

  // Cập nhật settings nếu có wedding / receiver
  await query(
    `UPDATE lich_nha.families
     SET settings = settings || $2::jsonb
     WHERE id = $1`,
    [
      familyId,
      JSON.stringify({
        greeting_receiver_member_id: receiverMemberId,
        wedding_event_id: weddingEventId,
        wedding_date: weddingDate,
      }),
    ]
  );

  // 5. Nhãn & Người quen
  const tagMap = new Map();
  const tagColors = ['#9B1C1C', '#C2410C', '#A16207', '#166534', '#4B5563', '#7C2D12'];
  const defaultTags = data.tags || ['Bạn bè', 'Đồng nghiệp', 'Hàng xóm', 'Họ hàng xa', 'Học viên', 'Đối tác'];
  for (let i = 0; i < defaultTags.length; i++) {
    const tName = defaultTags[i];
    const tRes = await query(
      `INSERT INTO lich_nha.tags (family_id, name, color, created_by)
       VALUES ($1, $2, $3, $4) ON CONFLICT (family_id, name) DO UPDATE SET color = EXCLUDED.color RETURNING id`,
      [familyId, tName, tagColors[i % tagColors.length], adminMemberId]
    );
    tagMap.set(tName, tRes.rows[0].id);
  }

  for (const c of data.contacts || []) {
    const ownerId = memberByName.get(c.owner) || adminMemberId;
    const [bCal, bDay, bMonth, bYear] = Array.isArray(c.birth) ? c.birth : [null, null, null, null];
    const cRes = await query(
      `INSERT INTO lich_nha.contacts (
        family_id, owner_member_id, visibility, display_name,
        birth_calendar, birth_day, birth_month, birth_year, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [
        familyId,
        ownerId,
        c.visibility || 'rieng',
        c.display_name,
        bCal,
        bDay,
        bMonth,
        bYear ?? null,
        c.notes || null,
      ]
    );
    const contactId = cRes.rows[0].id;

    for (const tName of c.tags || []) {
      const tagId = tagMap.get(tName);
      if (tagId) {
        await query(
          'INSERT INTO lich_nha.contact_tags (contact_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [contactId, tagId]
        );
      }
    }

    if (bCal && bDay && bMonth) {
      await query(
        `INSERT INTO lich_nha.events (
          family_id, kind, title, source_contact_id, visibility, owner_member_id,
          calendar, lunar_day, lunar_month, solar_day, solar_month,
          repeat, remind_offsets, color, created_by
        ) VALUES ($1,'sinh_nhat',$2,$3,$4,$5,$6,$7,$8,$9,$10,'nam',$11,'#C2410C',$5)`,
        [
          familyId,
          `Sinh nhật ${c.display_name}`,
          contactId,
          c.visibility || 'rieng',
          ownerId,
          bCal,
          bCal === 'am' ? bDay : null,
          bCal === 'am' ? bMonth : null,
          bCal === 'duong' ? bDay : null,
          bCal === 'duong' ? bMonth : null,
          [1, 0],
        ]
      );
    }

    for (const kn of c.ky_niem || []) {
      const isLunar = Array.isArray(kn.lunar);
      await query(
        `INSERT INTO lich_nha.events (
          family_id, kind, title, source_contact_id, visibility, owner_member_id,
          calendar, lunar_day, lunar_month, solar_day, solar_month,
          repeat, remind_offsets, color, created_by
        ) VALUES ($1,'ky_niem',$2,$3,$4,$5,$6,$7,$8,$9,$10,'nam',$11,'#A16207',$5)`,
        [
          familyId,
          kn.title,
          contactId,
          c.visibility || 'rieng',
          ownerId,
          isLunar ? 'am' : 'duong',
          isLunar ? kn.lunar[0] : null,
          isLunar ? kn.lunar[1] : null,
          !isLunar && Array.isArray(kn.solar) ? kn.solar[0] : null,
          !isLunar && Array.isArray(kn.solar) ? kn.solar[1] : null,
          [1, 0],
        ]
      );
    }
  }

  // 6. Ghi chú việc vặt
  const todayStr = todayVnIso();
  for (const qn of data.quick_notes || []) {
    const due = qn.due_in_days != null ? addDaysIso(todayStr, qn.due_in_days) : todayStr;
    await query(
      `INSERT INTO lich_nha.quick_notes (family_id, member_id, text, due_date)
       VALUES ($1, $2, $3, $4)`,
      [familyId, receiverMemberId || adminMemberId, qn.text, due]
    );
  }

  // 7. Kho lời chúc (64 câu từ seed/kho-loi-chuc.json)
  const kho = loadJson('seed/kho-loi-chuc.json');
  let greetingCount = 0;
  for (const cau of kho.cau || []) {
    const isPrivate = cau.loai === 'yeu_thuong' || cau.loai === 'ky_niem_cuoi';
    await query(
      `INSERT INTO lich_nha.greetings (
        family_id, kind, content, source, approved, private_to_member_id, submitted_by
      ) VALUES ($1, $2, $3, $4, true, $5, $6)`,
      [
        familyId,
        cau.loai,
        cau.noi_dung,
        cau.nguon || 'TPAI soạn',
        isPrivate ? receiverMemberId : null,
        adminMemberId,
      ]
    );
    greetingCount++;
  }

  // 8. Sinh lịch 2026 -> 2030 (đủ 24 tháng tới và các mốc kiểm tra như 15/05/2030)
  const fromDate = '2026-01-01';
  const toDate = addMonthsIso(todayStr, 48); // tới hết 2030
  const { insertedCount } = await generateOccurrences(familyId, fromDate, toDate, {
    checklistMau: data.checklist_mau,
  });

  return {
    familyId,
    familyName,
    greetingCount,
    insertedCount,
  };
}

function addDaysIso(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}
