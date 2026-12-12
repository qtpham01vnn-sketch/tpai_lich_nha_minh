'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Film,
  Music,
  Trash2,
  Download,
  X,
  Loader2,
  HeartHandshake,
} from 'lucide-react';

export interface MemoryPhoto {
  id: string;
  taken_on: string | null;
  caption: string | null;
  url: string;
  uploaded_by: string | null;
  uploaded_by_name?: string | null;
}

interface MemoryAlbumSectionProps {
  takenOn?: string;
  allowDateEdit?: boolean;
  defaultCaption?: string;
  lunarLabel?: string;
  currentMemberId?: string;
  isAdmin?: boolean;
  title?: string;
}

type MusicPreset = 'warm' | 'nostalgic' | 'happy' | 'custom' | 'none';

async function compressImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được file ảnh'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Không giải mã được ảnh'));
    el.src = dataUrl;
  });

  const maxSide = 1080;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ xử lý ảnh');
  ctx.drawImage(img, 0, 0, w, h);

  let out = canvas.toDataURL('image/jpeg', 0.8);
  if (out.length > 420000) {
    out = canvas.toDataURL('image/jpeg', 0.62);
  }
  return out;
}

function schedulePresetMusic(
  ctx: AudioContext,
  dest: MediaStreamAudioDestinationNode,
  preset: Exclude<MusicPreset, 'custom' | 'none'>,
  totalSec: number
) {
  const master = ctx.createGain();
  master.gain.value = 0.22;
  master.connect(dest);
  master.connect(ctx.destination);

  const progressions: Record<typeof preset, { tempo: number; chords: number[][] }> = {
    warm: {
      tempo: 0.9,
      chords: [
        [261.63, 329.63, 392.0], // C
        [196.0, 246.94, 392.0],  // G
        [220.0, 261.63, 329.63], // Am
        [174.61, 220.0, 349.23], // F
      ],
    },
    nostalgic: {
      tempo: 1.15,
      chords: [
        [174.61, 220.0, 261.63], // F
        [261.63, 329.63, 392.0], // C
        [293.66, 349.23, 440.0], // Dm
        [233.08, 293.66, 349.23], // Bb
      ],
    },
    happy: {
      tempo: 0.65,
      chords: [
        [261.63, 329.63, 392.0, 523.25],
        [174.61, 220.0, 261.63, 440.0],
        [196.0, 246.94, 293.66, 392.0],
        [261.63, 329.63, 392.0, 523.25],
      ],
    },
  };

  const cfg = progressions[preset];
  const start = ctx.currentTime + 0.05;
  let t = start;
  let step = 0;

  while (t < start + totalSec) {
    const chord = cfg.chords[step % cfg.chords.length];
    chord.forEach((freq, idx) => {
      const noteStart = t + idx * (cfg.tempo * 0.22);
      if (noteStart >= start + totalSec) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, noteStart);

      const dur = Math.min(cfg.tempo * 1.4, start + totalSec - noteStart);
      g.gain.setValueAtTime(0.0001, noteStart);
      g.gain.exponentialRampToValueAtTime(idx === 0 ? 0.45 : 0.25, noteStart + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, noteStart + Math.max(0.15, dur));

      osc.connect(g);
      g.connect(master);
      osc.start(noteStart);
      osc.stop(noteStart + Math.max(0.2, dur) + 0.05);
    });
    t += cfg.tempo;
    step++;
  }
}

function pickRecorderMime(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  if (typeof MediaRecorder === 'undefined') return { mimeType: '', ext: 'webm' };
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

function drawRoundedCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number,
  zoom: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const imgRatio = img.width / img.height;
  let drawW = size;
  let drawH = size;
  if (imgRatio > 1) {
    drawH = size;
    drawW = size * imgRatio;
  } else {
    drawW = size;
    drawH = size / imgRatio;
  }
  drawW *= zoom;
  drawH *= zoom;
  const x = (size - drawW) / 2;
  const y = (size - drawH) / 2;
  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

export function MemoryAlbumSection({
  takenOn,
  allowDateEdit = false,
  defaultCaption,
  lunarLabel,
  currentMemberId,
  isAdmin,
  title = 'Góc Ảnh kỷ niệm & Video',
}: MemoryAlbumSectionProps) {
  const [photos, setPhotos] = useState<MemoryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    takenOn || new Date().toISOString().slice(0, 10)
  );
  const [filterDate, setFilterDate] = useState(takenOn && !allowDateEdit ? takenOn : '');
  const [caption, setCaption] = useState(allowDateEdit && defaultCaption ? defaultCaption : '');
  const [statusMsg, setStatusMsg] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<MemoryPhoto | null>(null);

  // Video maker states
  const [showVideoBox, setShowVideoBox] = useState(false);
  const [musicPreset, setMusicPreset] = useState<MusicPreset>('warm');
  const [customAudioFile, setCustomAudioFile] = useState<File | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoExt, setVideoExt] = useState('webm');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function loadPhotos() {
    setLoading(true);
    try {
      const targetDate = allowDateEdit ? filterDate : takenOn;
      const q = targetDate ? `?taken_on=${encodeURIComponent(targetDate)}` : '';
      const res = await fetch(`/api/ky-niem${q}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setPhotos(data.photos || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (takenOn) setSelectedDate(takenOn);
  }, [takenOn]);

  useEffect(() => {
    loadPhotos();
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [takenOn, filterDate]);

  async function handleSelectFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (files.length === 0) return;
    setUploading(true);
    setStatusMsg('');
    let added = 0;

    try {
      for (const file of files) {
        const compressed = await compressImageFile(file);
        const res = await fetch('/api/ky-niem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: compressed,
            caption: caption.trim() || defaultCaption || '',
            taken_on: allowDateEdit ? selectedDate : takenOn,
          }),
        });
        const data = await res.json();
        if (res.ok && data.photo) {
          added++;
          setPhotos((prev) => [data.photo, ...prev]);
        }
      }
      if (added > 0) {
        setCaption('');
        setStatusMsg(`Đã lưu ${added} ảnh kỷ niệm.`);
      } else {
        setStatusMsg('Chưa lưu được ảnh, Thầy thử chọn ảnh nhẹ hơn giúp em.');
      }
    } catch {
      setStatusMsg('Có lỗi khi xử lý ảnh.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/ky-niem/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      if (previewPhoto?.id === id) setPreviewPhoto(null);
    }
  }

  async function handleBuildVideo() {
    if (photos.length === 0) return;
    if (typeof MediaRecorder === 'undefined') {
      setStatusMsg('Trình duyệt trên máy này chưa hỗ trợ ghép video.');
      return;
    }

    setRendering(true);
    setRenderProgress(0);
    setStatusMsg('');
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl('');
    }

    const size = 720;
    const secPerPhoto = 3.2;
    const selected = [...photos].reverse().slice(0, 12);
    const totalSec = selected.length * secPerPhoto;

    let audioCtx: AudioContext | null = null;
    try {
      const loadedImgs = await Promise.all(
        selected.map(
          (p) =>
            new Promise<HTMLImageElement>((resolve, reject) => {
              const img = new Image();
              img.onload = () => resolve(img);
              img.onerror = () => reject(new Error('Không tải được ảnh'));
              img.src = p.url;
            })
        )
      );

      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      const stream = canvas.captureStream(30);

      if (musicPreset !== 'none') {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioCtor();
        const dest = audioCtx.createMediaStreamDestination();

        if (musicPreset === 'custom' && customAudioFile) {
          const buf = await customAudioFile.arrayBuffer();
          const decoded = await audioCtx.decodeAudioData(buf);
          const src = audioCtx.createBufferSource();
          src.buffer = decoded;
          src.loop = true;
          const g = audioCtx.createGain();
          g.gain.value = 0.75;
          src.connect(g);
          g.connect(dest);
          src.start();
        } else if (musicPreset !== 'custom') {
          schedulePresetMusic(audioCtx, dest, musicPreset, totalSec);
        }

        dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      }

      const { mimeType, ext } = pickRecorderMime();
      setVideoExt(ext);
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_200_000 })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
      });

      recorder.start(200);
      const startMs = performance.now();

      await new Promise<void>((resolve) => {
        function frame() {
          const elapsed = (performance.now() - startMs) / 1000;
          if (elapsed >= totalSec) {
            setRenderProgress(100);
            resolve();
            return;
          }
          setRenderProgress(Math.min(99, Math.round((elapsed / totalSec) * 100)));

          const idx = Math.min(selected.length - 1, Math.floor(elapsed / secPerPhoto));
          const localT = (elapsed - idx * secPerPhoto) / secPerPhoto;
          const zoom = 1 + localT * 0.08;
          const fade = localT < 0.12 ? localT / 0.12 : localT > 0.88 ? (1 - localT) / 0.12 : 1;

          ctx.fillStyle = '#2A1D13';
          ctx.fillRect(0, 0, size, size);
          drawRoundedCover(ctx, loadedImgs[idx], size, zoom, Math.max(0.15, Math.min(1, fade)));

          // Thanh tiêu đề trên
          const topGrad = ctx.createLinearGradient(0, 0, 0, 120);
          topGrad.addColorStop(0, 'rgba(42, 29, 19, 0.82)');
          topGrad.addColorStop(1, 'rgba(42, 29, 19, 0)');
          ctx.fillStyle = topGrad;
          ctx.fillRect(0, 0, size, 120);

          ctx.fillStyle = '#FFF8EC';
          ctx.font = 'bold 28px sans-serif';
          ctx.fillText(defaultCaption || 'Kỷ niệm Nhà mình', 28, 46);
          if (takenOn || lunarLabel) {
            ctx.fillStyle = '#FCD34D';
            ctx.font = '600 20px sans-serif';
            const dateStr = [takenOn ? takenOn.split('-').reverse().join('/') : '', lunarLabel || '']
              .filter(Boolean)
              .join(' · ');
            ctx.fillText(dateStr, 28, 78);
          }

          // Thanh chú thích dưới
          const captionText = selected[idx].caption || '';
          if (captionText) {
            const botGrad = ctx.createLinearGradient(0, size - 110, 0, size);
            botGrad.addColorStop(0, 'rgba(42, 29, 19, 0)');
            botGrad.addColorStop(1, 'rgba(42, 29, 19, 0.86)');
            ctx.fillStyle = botGrad;
            ctx.fillRect(0, size - 110, size, 110);

            ctx.fillStyle = '#FFF8EC';
            ctx.font = '600 22px sans-serif';
            ctx.fillText(captionText.slice(0, 48), 28, size - 34);
          }

          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });

      recorder.stop();
      const blob = await donePromise;
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      setStatusMsg('Đã ghép xong video kỷ niệm có nhạc!');
    } catch {
      setStatusMsg('Chưa ghép được video, vui lòng thử lại hoặc chọn không nhạc.');
    } finally {
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      setRendering(false);
    }
  }

  return (
    <section className="rounded-3xl border border-[#E6D5BE] bg-[#FFFDF8] p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-[#3B2A1A]">
          <HeartHandshake className="h-6 w-6 text-[#9B1C1C]" />
          <span>{title}</span>
        </h2>
        {photos.length > 0 && (
          <button
            type="button"
            onClick={() => setShowVideoBox((v) => !v)}
            className="touch-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#9B1C1C] bg-[#FFF8EC] px-4 py-2 text-base font-bold text-[#9B1C1C]"
          >
            <Film className="h-5 w-5" />
            <span>{showVideoBox ? 'Đóng ghép video' : 'Ghép ảnh thành Video'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        {allowDateEdit && (
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Ngày chụp ảnh kỷ niệm"
            className="min-h-[48px] rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3 text-base font-semibold text-[#3B2A1A]"
          />
        )}
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Lời ghi nhớ cho ảnh (ví dụ: Mùng 1 Tết cả nhà sum họp)..."
          className="min-h-[48px] flex-1 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] px-3.5 text-base"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleSelectFiles}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="touch-btn shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#9B1C1C] px-5 py-3 text-lg font-bold text-[#FFF8EC] disabled:opacity-50"
        >
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
          <span>{uploading ? 'Đang lưu ảnh...' : 'Thêm ảnh kỷ niệm'}</span>
        </button>
      </div>

      {allowDateEdit && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-[#6B5340]">Lọc xem:</span>
          <button
            type="button"
            onClick={() => setFilterDate('')}
            className={`rounded-full px-3 py-1 font-semibold ${
              !filterDate ? 'bg-[#9B1C1C] text-[#FFF8EC]' : 'border border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A]'
            }`}
          >
            Tất cả ảnh
          </button>
          <button
            type="button"
            onClick={() => setFilterDate(selectedDate)}
            className={`rounded-full px-3 py-1 font-semibold ${
              filterDate === selectedDate
                ? 'bg-[#9B1C1C] text-[#FFF8EC]'
                : 'border border-[#E6D5BE] bg-[#FFF8EC] text-[#3B2A1A]'
            }`}
          >
            Chỉ ngày {selectedDate.split('-').reverse().join('/')}
          </button>
        </div>
      )}

      {statusMsg && (
        <p className="rounded-xl bg-[#DCFCE7] px-3 py-2 text-base font-semibold text-[#166534]">
          {statusMsg}
        </p>
      )}

      {showVideoBox && photos.length > 0 && (
        <div className="space-y-3 rounded-2xl border-2 border-[#E6D5BE] bg-[#FFF8EC] p-4">
          <div className="flex items-center gap-2 text-lg font-bold text-[#3B2A1A]">
            <Music className="h-5 w-5 text-[#9B1C1C]" />
            <span>Chọn nhạc nền cho Video Album ({Math.min(photos.length, 12)} ảnh)</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={musicPreset}
              onChange={(e) => setMusicPreset(e.target.value as MusicPreset)}
              className="min-h-[46px] rounded-xl border border-[#E6D5BE] bg-white px-3 text-base font-medium"
            >
              <option value="warm">Nhạc nhẹ: Ấm áp gia đình</option>
              <option value="nostalgic">Nhạc nhẹ: Hoài niệm êm dịu</option>
              <option value="happy">Nhạc vui: Sum họp rộn ràng</option>
              <option value="custom">Tự chọn file nhạc (.mp3 / .m4a) từ máy</option>
              <option value="none">Không nhạc nền</option>
            </select>

            {musicPreset === 'custom' && (
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => setCustomAudioFile(e.target.files?.[0] || null)}
                className="min-h-[46px] rounded-xl border border-[#E6D5BE] bg-white px-3 py-2 text-sm"
              />
            )}
          </div>

          <button
            type="button"
            disabled={rendering || (musicPreset === 'custom' && !customAudioFile)}
            onClick={handleBuildVideo}
            className="touch-btn w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#166534] px-5 py-2.5 text-lg font-bold text-[#FFF8EC] disabled:opacity-50"
          >
            {rendering ? <Loader2 className="h-5 w-5 animate-spin" /> : <Film className="h-5 w-5" />}
            <span>
              {rendering ? `Đang ghép video... ${renderProgress}%` : 'Bắt đầu ghép Video ngay'}
            </span>
          </button>

          {videoUrl && (
            <div className="space-y-2 pt-2">
              <video src={videoUrl} controls className="w-full max-w-md rounded-2xl border border-[#E6D5BE]" />
              <a
                href={videoUrl}
                download={`ky-niem-${takenOn || 'nha-minh'}.${videoExt}`}
                className="touch-btn inline-flex items-center gap-2 rounded-2xl bg-[#9B1C1C] px-5 py-2.5 text-base font-bold text-[#FFF8EC]"
              >
                <Download className="h-5 w-5" />
                <span>Tải video về máy (.{videoExt})</span>
              </a>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-base text-[#6B5340]">Đang tải ảnh kỷ niệm...</p>
      ) : photos.length === 0 ? (
        <p className="text-base text-[#6B5340]">
          Chưa có ảnh kỷ niệm nào cho dịp này. Cả nhà chụp vài tấm lưu lại để sang năm xem lại nhé.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p) => (
            <div
              key={p.id}
              className="group relative overflow-hidden rounded-2xl border border-[#E6D5BE] bg-[#FFF8EC]"
            >
              <button type="button" onClick={() => setPreviewPhoto(p)} className="block w-full text-left">
                <img
                  src={p.url}
                  alt={p.caption || 'Ảnh kỷ niệm'}
                  className="h-36 w-full object-cover"
                />
                {p.caption && (
                  <p className="line-clamp-2 px-2.5 py-1.5 text-sm font-medium text-[#3B2A1A]">
                    {p.caption}
                  </p>
                )}
              </button>
              {(isAdmin || (currentMemberId && p.uploaded_by === currentMemberId)) && (
                <button
                  type="button"
                  aria-label="Xóa ảnh"
                  onClick={() => handleDelete(p.id)}
                  className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1.5 text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {previewPhoto && (
        <div
          role="dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="max-w-lg w-full rounded-3xl bg-[#FFFDF8] p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-[#9B1C1C]">
                {previewPhoto.taken_on ? previewPhoto.taken_on.split('-').reverse().join('/') : ''}
                {previewPhoto.uploaded_by_name ? ` · ${previewPhoto.uploaded_by_name}` : ''}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="rounded-full p-1.5 hover:bg-[#F7ECDA]"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <img
              src={previewPhoto.url}
              alt={previewPhoto.caption || 'Ảnh kỷ niệm'}
              className="max-h-[65vh] w-full rounded-2xl object-contain bg-[#2A1D13]"
            />
            {previewPhoto.caption && (
              <p className="text-lg font-medium text-[#3B2A1A]">{previewPhoto.caption}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
