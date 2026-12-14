import React from 'react';
import { Archive, CheckCircle2, Layers, Cpu, Image as ImageIcon } from 'lucide-react';
import { LUAU_SCRIPTS, downloadRojoZip } from '../luau';

export const SetupGuide: React.FC = () => {
  return (
    <div className="h-full overflow-y-auto bg-[#0B0E17] px-6 py-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-100">
              คู่มือการนำเข้า Roblox Studio, Acode และ Rojo
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              วางสคริปต์ทั้ง 12 ไฟล์ตามลำดับ Service ด้านล่าง แล้วกด Play ได้ทันทีโดยไม่ต้องสร้าง ScreenGui หรือ RemoteEvent เอง
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadRojoZip()}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-purple-500 whitespace-nowrap shrink-0"
          >
            <Archive className="h-4 w-4" />
            ดาวน์โหลด Rojo ZIP
          </button>
        </div>

        {/* Service Placement Table */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-purple-400" />
            <h2 className="font-display text-lg font-bold text-slate-100">
              01. ตำแหน่งไฟล์ใน Roblox Studio Explorer
            </h2>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#14192B]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#1A2037] text-slate-300">
                  <th className="px-4 py-3 font-semibold">เส้นทางใน Roblox Studio</th>
                  <th className="px-4 py-3 font-semibold">ชนิดสคริปต์</th>
                  <th className="px-4 py-3 font-semibold">หน้าที่หลัก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {LUAU_SCRIPTS.filter((s) => s.scriptType !== 'JSON').map((s) => (
                  <tr key={s.id} className="hover:bg-[#192038]">
                    <td className="px-4 py-3 font-mono text-slate-100">{s.studioPath}</td>
                    <td className="px-4 py-3 font-mono text-purple-300 whitespace-nowrap">
                      {s.scriptType}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{s.summaryThai}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Two-column Quick Steps */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#14192B] p-5">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-emerald-400" />
              <h2 className="font-display text-base font-bold text-slate-100">
                02. วิธีซิงก์ผ่าน Acode / GitHub / Rojo
              </h2>
            </div>
            <ol className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li>1. กดดาวน์โหลดไฟล์ <span className="font-mono text-purple-300">AnimePixelMoonLegends-Roblox-Rojo.zip</span></li>
              <li>2. แตกไฟล์เข้าโฟลเดอร์โปรเจกต์ใน Acode หรือพุชขึ้น GitHub Repository ได้ทันที</li>
              <li>3. รันคำสั่ง <span className="font-mono text-amber-300">rojo serve default.project.json</span> แล้วกด Connect ในปลั๊กอิน Rojo ของ Roblox Studio</li>
              <li>4. เปิด <span className="font-semibold text-white">Game Settings → Security → Enable Studio Access to API Services</span> เพื่อให้ DataStoreService ทำงานใน Studio</li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#14192B] p-5">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-base font-bold text-slate-100">
                03. การเปลี่ยน Sprite Sheet และฉากหลัง 2D
              </h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  ผูก Master Sprite Sheet พื้นหลังโปร่งใสขนาด 1024×1024 (4×4 ช่องละ 256×256: <span className="font-mono text-sky-300">rbxassetid://123024748093506</span>) ไว้ใน <span className="font-mono text-slate-100">SpriteConfig.lua</span> พร้อม <span className="font-mono text-amber-300">ScaleType = Enum.ScaleType.Fit</span>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  คลาส <span className="font-mono text-purple-300">SpriteAnimator</span> สลับท่า <span className="font-mono text-slate-100">IDLE / WINDUP / STRIKE / FOLLOW_THROUGH / DASH</span> และกลับด้านศัตรูหันซ้ายอัตโนมัติด้วย <span className="font-mono text-slate-100">ImageRectSize.X = -CellWidth</span>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  ตัวละครและกรอบรูปพอร์ตเทรตทั้งหมดเปิด <span className="font-mono text-slate-100">ResamplerMode = Pixelated</span> ให้อัตโนมัติเพื่อให้ภาพพิกเซลคมชัดไม่เบลอ
                </span>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
};
