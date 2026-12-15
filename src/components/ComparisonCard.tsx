"use client";

import { calcNetScenarios, won, type TaxType } from "@/lib/pay";

/**
 * 3.3% 원천징수 · 4대보험(9.717%) · 공제 없음 세 가지 실수령액을 한 카드에서 비교한다.
 * 행을 누르면 그 공제 방식이 계산에 바로 적용된다.
 */
export function ComparisonCard({
  gross,
  taxType,
  onSelect,
}: {
  gross: number;
  taxType: TaxType;
  onSelect: (next: TaxType) => void;
}) {
  const scenarios = calcNetScenarios(gross);
  const insured = scenarios.find((item) => item.id === "insurance");
  const freelancer = scenarios.find((item) => item.id === "freelancer");
  const diff33 = freelancer && insured ? freelancer.net - insured.net : 0;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-card">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-bold text-ink">공제 방식별 실수령액</h2>
        <span className="shrink-0 text-[11px] text-ink-faint">세전 {won(gross)}원 기준</span>
      </div>
      <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
        같은 급여라도 계약 형태에 따라 통장에 들어오는 금액이 달라져요.
      </p>

      <div className="mt-3 space-y-1.5">
        {scenarios.map((scenario) => {
          const active = taxType === scenario.id;
          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onSelect(scenario.id)}
              aria-pressed={active}
              className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition active:scale-[0.99] ${
                active ? "bg-brand-50 ring-1 ring-brand" : "bg-grey-50 ring-1 ring-transparent"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
                  {scenario.label}
                  {active ? (
                    <span className="rounded-md bg-brand px-1.5 py-0.5 text-[9px] font-bold text-white">
                      적용 중
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  {scenario.ratePercent > 0
                    ? `공제 ${scenario.ratePercent.toFixed(3).replace(/0+$/, "").replace(/\.$/, "")}% · -${won(scenario.deduction)}원`
                    : "공제 없음 · 세전 그대로"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="tnum text-[15px] font-bold text-ink">{won(scenario.net)}원</p>
                <p
                  className={`tnum mt-0.5 text-[10px] font-semibold ${
                    scenario.diffVsInsurance > 0 ? "text-positive" : "text-ink-faint"
                  }`}
                >
                  {scenario.diffVsInsurance > 0
                    ? `4대보험보다 +${won(scenario.diffVsInsurance)}원`
                    : "4대보험 기준"}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {diff33 !== 0 ? (
        <p className="mt-3 rounded-xl bg-grey-100 px-3 py-2.5 text-[11px] leading-relaxed text-ink-2">
          이번 달 기준 <b className="font-bold">3.3% 원천징수가 4대보험보다 {won(diff33)}원 더</b>{" "}
          받아요. 대신 4대보험은 국민연금·건강보험 가입 이력이 남아요.
        </p>
      ) : null}

      <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
        4대보험 모드에는 근로소득세(간이세액)가 빠져 있어 실제 명세서와 소액 차이가 날 수 있어요.
      </p>
    </section>
  );
}
