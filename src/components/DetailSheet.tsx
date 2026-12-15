"use client";

import { useEffect, useState } from "react";
import {
  AD_NOTICE_ITEMS,
  AD_NOTICE_LEAD,
  AD_NOTICE_TITLE,
  adSdkAvailable,
  showRewardedAd,
} from "@/lib/ads";
import { won, type EmployerCost } from "@/lib/pay";
import { buildEmployerText, buildReceiptText, type PaySummary } from "@/lib/summary";
import { copyText } from "@/lib/clipboard";
import { Receipt } from "@/components/Receipt";
import { RealPayCheck } from "@/components/RealPayCheck";
import { AmountRow } from "@/components/ui";

export type Role = "worker" | "owner";

/**
 * 상세 리포트 시트.
 *  - 잠겨 있으면 앱인토스 광고 사전 안내를 먼저 보여주고,
 *  - 확인을 한 번 하면 이후에는 안내 없이 바로 상세가 열린다.
 */
export function DetailSheet({
  open,
  onClose,
  unlocked,
  onUnlock,
  role,
  summary,
  employer,
  workerNet,
  actualText,
  onActualTextChange,
}: {
  open: boolean;
  onClose: () => void;
  unlocked: boolean;
  onUnlock: () => void;
  role: Role;
  summary: PaySummary;
  employer: EmployerCost;
  workerNet: number;
  actualText: string;
  onActualTextChange: (next: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<"receipt" | "employer" | null>(null);

  useEffect(() => {
    if (!open) return;
    setMessage(null);
    setPending(false);
    setCopied(null);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!open) return null;

  const handleWatch = async () => {
    setPending(true);
    const result = await showRewardedAd();
    setPending(false);
    if (result.status === "dismissed") {
      setMessage(result.message ?? "광고를 끝까지 본 뒤 열 수 있어요.");
      return;
    }
    onUnlock();
  };

  const copyReceipt = async () => {
    if (await copyText(buildReceiptText(summary))) setCopied("receipt");
  };

  const copyEmployer = async () => {
    if (await copyText(buildEmployerText(summary, employer, workerNet))) setCopied("employer");
  };

  const title = !unlocked
    ? "상세 리포트"
    : role === "owner"
      ? "인건비 상세"
      : "상세 공제 리포트";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 bg-ink/50 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-sheet-title"
        className="relative max-h-[92vh] w-full max-w-md animate-sheet overflow-y-auto overscroll-contain rounded-t-3xl bg-grey-100 pb-[calc(24px+env(safe-area-inset-bottom))]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-grey-200/70 bg-grey-100/95 px-5 py-3.5 backdrop-blur">
          <h2 id="detail-sheet-title" className="text-[16px] font-bold text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="상세 리포트 닫기"
            className="grid h-8 w-8 place-items-center rounded-lg bg-white text-[13px] text-ink-muted"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 px-4 pt-4">
          {!unlocked ? (
            <>
              <div className="rounded-2xl bg-white p-5 shadow-card">
                <span className="inline-flex rounded-md bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700">
                  광고 안내
                </span>
                <p className="mt-2.5 text-[16px] font-bold leading-snug text-ink">
                  {AD_NOTICE_TITLE}
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">{AD_NOTICE_LEAD}</p>

                <div className="mt-3 rounded-xl bg-grey-50 px-3.5 py-3">
                  <p className="text-[11px] font-bold text-ink-2">상세 리포트에서 볼 수 있어요</p>
                  <ul className="mt-1.5 space-y-1">
                    {AD_NOTICE_ITEMS.map((item) => (
                      <li key={item} className="flex gap-1.5 text-[11px] leading-relaxed text-ink-muted">
                        <span aria-hidden="true" className="text-brand">
                          ✓
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="mt-3 text-[11px] leading-relaxed text-ink-2">
                  이번 달 예상 금액과 달력 입력은 광고 없이 계속 볼 수 있어요. 상세 리포트는 한 번
                  확인하면 다시 안내하지 않아요.
                </p>

                {!adSdkAvailable() ? (
                  <p className="mt-2 rounded-xl bg-grey-100 px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
                    지금은 광고가 연결되기 전이라, 확인을 누르면 광고 없이 바로 열려요.
                  </p>
                ) : null}

                {message ? (
                  <p className="mt-2 rounded-xl bg-negative/5 px-3 py-2 text-[11px] font-semibold text-negative">
                    {message}
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleWatch}
                disabled={pending}
                className="w-full rounded-2xl bg-brand py-4 text-[15px] font-bold text-white transition active:scale-[0.99] disabled:opacity-60"
              >
                {pending ? "광고를 준비하고 있어요…" : "확인하고 상세 리포트 보기"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-2xl bg-white py-3.5 text-[14px] font-semibold text-ink-muted"
              >
                다음에 볼게요
              </button>
            </>
          ) : role === "owner" ? (
            <>
              <section className="rounded-2xl bg-white p-5 shadow-card">
                <h3 className="text-[14px] font-bold text-ink">지급 급여</h3>
                <div className="mt-2">
                  <AmountRow label="기본급" value={`${won(summary.basePay)}원`} />
                  <AmountRow
                    label="주휴수당"
                    sub={summary.holidayNote}
                    value={`${won(summary.holidayPay)}원`}
                  />
                  {summary.overtimePay > 0 ? (
                    <AmountRow label="연장수당" value={`${won(summary.overtimePay)}원`} />
                  ) : null}
                  {summary.nightPay > 0 ? (
                    <AmountRow label="야간가산" value={`${won(summary.nightPay)}원`} />
                  ) : null}
                  <div className="mt-1.5 flex items-center justify-between border-t border-grey-100 pt-2">
                    <span className="text-[13px] font-bold text-ink">지급 급여 합계</span>
                    <span className="tnum text-[15px] font-bold text-ink">
                      {won(employer.payroll)}원
                    </span>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl bg-white p-5 shadow-card">
                <h3 className="text-[14px] font-bold text-ink">사업주 4대보험 항목별</h3>
                <div className="mt-2 divide-y divide-grey-100">
                  {employer.lines.map((line) => (
                    <div key={line.key} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-ink-2">{line.label}</p>
                        <p className="text-[10px] text-ink-faint">
                          급여의 {(line.rate * 100).toFixed(2)}%
                        </p>
                      </div>
                      <span className="tnum shrink-0 text-[13px] font-semibold text-ink">
                        {won(line.amount)}원
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between rounded-xl bg-grey-50 px-3.5 py-2.5">
                  <span className="text-[12px] font-semibold text-ink-2">
                    부담 합계 ({(employer.contributionRate * 100).toFixed(2)}%)
                  </span>
                  <span className="tnum text-[14px] font-bold text-ink">
                    +{won(employer.totalContribution)}원
                  </span>
                </div>
                <div className="mt-2 flex items-end justify-between rounded-xl bg-brand-50 px-3.5 py-3">
                  <span className="text-[12px] font-bold text-brand-700">월 총인건비</span>
                  <span className="tnum text-[19px] font-bold text-brand-700">
                    {won(employer.totalCost)}원
                  </span>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
                  산재보험은 업종 요율({(employer.industrialAccidentRate * 100).toFixed(2)}%)을
                  적용했어요. 퇴직급여 충당금과 복리후생은 포함되지 않았어요.
                </p>
              </section>

              <button
                type="button"
                onClick={copyEmployer}
                aria-live="polite"
                className="w-full rounded-2xl bg-ink py-4 text-[14px] font-bold text-white transition active:scale-[0.99]"
              >
                {copied === "employer" ? "✅ 인건비 명세 복사 완료!" : "📋 인건비 명세 복사하기"}
              </button>

              <section className="rounded-2xl bg-white p-5 shadow-card">
                <h3 className="text-[14px] font-bold text-ink">직원 예상 실수령액 (참고)</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                  같은 급여에서 직원 몫 공제를 뺀 금액이에요. 급여명세서 안내에 쓸 수 있어요.
                </p>
                <p className="tnum mt-2 text-[22px] font-bold text-ink">{won(workerNet)}원</p>
              </section>
            </>
          ) : (
            <>
              <Receipt summary={summary} />

              <button
                type="button"
                onClick={copyReceipt}
                aria-live="polite"
                className="w-full rounded-2xl bg-ink py-4 text-[14px] font-bold text-white transition active:scale-[0.99]"
              >
                {copied === "receipt" ? "✅ 영수증 복사 완료!" : "📋 내 알바비 영수증 복사하기"}
              </button>

              <RealPayCheck
                summary={summary}
                actualText={actualText}
                onActualTextChange={onActualTextChange}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
