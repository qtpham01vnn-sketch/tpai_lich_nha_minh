export interface VanKhanInput {
  kind: string;
  title: string;
  lunarLabel: string;
  solarDate: string;
  personName?: string | null;
  location?: string | null;
}

export function buildVanKhan(input: VanKhanInput): { heading: string; body: string } {
  const solarVi = input.solarDate.split('-').reverse().join('/');
  const place = input.location || 'tại gia';
  const person = input.personName || input.title;

  if (input.kind === 'gio' || input.kind === 'moc_tang') {
    return {
      heading: `Văn khấn ${input.title}`,
      body: [
        'Nam mô A Di Đà Phật! (3 lần)',
        '',
        'Con kính lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.',
        'Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.',
        'Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân, ngài Bản gia Thổ địa Long mạch Tôn thần.',
        'Con kính lạy các cụ Tổ tiên nội ngoại, chư vị Hương linh gia tộc.',
        '',
        `Hôm nay là ngày ${input.lunarLabel} (Dương lịch: ${solarVi}), tại ${place}.`,
        `Nhân dịp ${input.title}, tín chủ chúng con cùng toàn thể con cháu trong gia đình thành tâm sửa biện hương hoa, lễ vật, trà quả, thắp nén tâm hương dâng lên trước án.`,
        `Kính mời hương linh ${person} cùng chư vị gia tiên tiền tổ nội ngoại đồng lai lâm hâm hưởng lễ vật, chứng giám lòng thành.`,
        '',
        'Cúi xin gia tiên phù hộ độ trì cho toàn gia chúng con luôn mạnh khỏe, bình an, thuận hòa, con cháu hiếu thảo, công việc hanh thông, vạn sự cát tường.',
        'Chúng con lễ bạc tâm thành, cúi xin chứng giám.',
        '',
        'Nam mô A Di Đà Phật! (3 lần)',
      ].join('\n'),
    };
  }

  if (input.kind === 'cung_thang') {
    return {
      heading: `Văn khấn ${input.title}`,
      body: [
        'Nam mô A Di Đà Phật! (3 lần)',
        '',
        'Con kính lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.',
        'Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.',
        'Con kính lạy ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo quân cùng chư vị Tôn thần.',
        'Con kính lạy Tổ tiên, Hiển khảo, Hiển tỷ, chư vị Hương linh.',
        '',
        `Hôm nay là ngày ${input.lunarLabel} (Dương lịch: ${solarVi}), nhân tiết ${input.title}.`,
        `Tín chủ chúng con thành tâm sửa biện hương hoa, lễ vật, trầu cau, trà quả dâng lên trước án tại ${place}.`,
        'Chúng con kính mời chư vị Tôn thần, gia tiên tiền tổ giáng lâm trước án chứng giám lòng thành, thụ hưởng lễ vật.',
        'Cúi xin phù hộ cho cả gia đình chúng con bốn mùa bình an, sức khỏe dồi dào, gia đạo êm ấm, làm ăn phát đạt.',
        '',
        'Nam mô A Di Đà Phật! (3 lần)',
      ].join('\n'),
    };
  }

  return {
    heading: `Văn khấn ${input.title}`,
    body: [
      'Nam mô A Di Đà Phật! (3 lần)',
      '',
      'Con kính lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.',
      'Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần, ngài Bản gia Táo quân, Thổ địa Tôn thần và chư vị Gia tiên.',
      '',
      `Hôm nay là ngày ${input.lunarLabel} (Dương lịch: ${solarVi}), nhân dịp ${input.title} tại ${place}.`,
      'Toàn thể gia đình chúng con thành tâm dâng hương hoa, lễ vật, kính mời chư vị Tôn thần và Gia tiên chứng giám.',
      'Nguyện cầu cho gia đình luôn bình an, mạnh khỏe, hòa thuận, mọi việc hanh thông tốt đẹp.',
      '',
      'Nam mô A Di Đà Phật! (3 lần)',
    ].join('\n'),
  };
}
