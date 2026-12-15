"use client";

import { INDUSTRIAL_ACCIDENT_PRESETS, won, type EmployerCost } from "@/lib/pay";
import { hoursText } from "@/lib/calendar";
import type { PaySummary } from "@/lib/summary";
import { AmountRow } from "@/components/ui";

/**
 * 사장님(자영업자) 총인건비 카드 — 지급 급여 + 사업주 4대보험 부담분.
 * 산재보험료율은 업종별로 달라서 프리셋으로 바꿀 수 있다.
 */
export function OwnerCostCard({
  summary,
  employer,
  workerNet,
  accidentRate,
  onAccidentRateChange,
}: {
  summary: PaySummary;
  employer: EmployerCost;
  workerNet: number;
  accidentRate: number;
  onAccidentRateChange: (rate: number) => void;
}) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-card">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-bold text-ink">사장님 부담 인건비</h2>
        <span className="shrink-0 text-[11px] text-ink-faint">2026년 요율</span>
      </div>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
        직원에게 주는 급여에 사업주 4대보험을 더한 실제 나가는 돈이에요.
      </p>

      <div className="mt-3 rounded-2xl bg-grey-50 px-4 py-3">
        <AmountRow
          label="기본급"
          sub={`${hoursText(summary.baseHours)}시간`}
          value={`${won(summary.basePay)}원`}
        />
        <AmountRow
          label="주휴수당"
          sub={summary.holidayEligible ? `${hoursText(summary.holidayHours)}시간` : "대상 아님"}
          value={`${won(summary.holidayPay)}원`}
          tone={summary.holidayEligible ? "default" : "muted"}
        />
        {summary.overtimePay > 0 ? (
          <AmountRow label="연장수당" sub={`${summary.overtimeMultiplier}배 가산`} value={`${won(summary.overtimePay)}원`} />
        ) : null}
        {summary.nightPay > 0 ? (
          <AmountRow label="야간가산" sub="0.5배 가산" value={`${won(summary.nightPay)}원`} />
        ) : null}
        <div className="mt-1.5 flex items-center justify-between border-t border-grey-200 pt-2">
          <span className="text-[12px] font-semibold text-ink-2">지급 급여 합계</span>
          <span className="tnum text-[14px] font-bold text-ink">{won(employer.payroll)}원</span>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-[12px] font-bold text-ink-2">사업주 4대보험 부담</p>
        <div className="mt-1.5">
          {employer.lines.map((line) => (
            <AmountRow
              key={line.key}
              label={line.label}
              value={`${won(line.amount)}원`}
              tone="muted"
            />
          ))}
        </div>
        <div className="mt-1.5 flex items-center justify-between border-t border-grey-200 pt-2">
          <span className="text-[12px] font-semibold text-ink-2">
            사업주 부담 합계
            <span className="ml-1 text-[10px] font-medium text-ink-faint">
              급여의 {(employer.contributionRate * 100).toFixed(2)}%
            </span>
          </span>
          <span className="tnum text-[14px] font-bold text-ink">
            +{won(employer.totalContribution)}원
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-end justify-between rounded-2xl bg-brand-50 px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold text-brand-700">월 총인건비</p>
          <p className="mt-0.5 text-[10px] text-brand-700/70">급여 + 사업주 부담</p>
        </div>
        <p className="tnum text-[20px] font-bold text-brand-700">{won(employer.totalCost)}원</p>
      </div>

      <div className="mt-3">
        <p className="text-[11px] font-semibold text-ink-muted">산재보험료율 (업종)</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {INDUSTRIAL_ACCIDENT_PRESETS.map((preset) => {
            const active = Math.abs(preset.rate - accidentRate) < 1e-9;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onAccidentRateChange(preset.rate)}
                aria-pressed={active}
                className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  active ? "bg-ink text-white" : "bg-grey-100 text-ink-muted"
                }`}
              >
                {preset.label} {(preset.rate * 100).toFixed(2)}%
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-grey-50 px-3 py-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-ink-muted">알바생 예상 실수령액 (참고)</span>
          <span className="tnum text-[12px] font-bold text-ink">{won(workerNet)}원</span>
        </div>
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
        퇴직급여 충당금, 식대·교통비 같은 복리후생, 고용안정 요율(150인 이상)은 빠져 있어요.
        국민연금은 기준소득월액 상한(659만원)이 적용돼요.
      </p>
    </section>
  );
}
