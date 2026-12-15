"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarPanel } from "@/components/CalendarPanel";
import { ComparisonCard } from "@/components/ComparisonCard";
import { DetailSheet, type Role } from "@/components/DetailSheet";
import { OwnerCostCard } from "@/components/OwnerCostCard";
import { Faq } from "@/components/Faq";
import { NumericInput, Segmented, Stepper, ToggleRow, WonInput } from "@/components/ui";
import {
  calcEmployerCost,
  calcPay,
  calcWeeklyHours,
  EMPLOYER_RATES,
  MIN_WAGE_2026,
  MIN_WAGE_2027,
  WEEKS_PER_MONTH,
  won,
  type PayInput,
  type TaxType,
} from "@/lib/pay";
import {
  calcCalendarPay,
  calendarInputOf,
  defaultCalendarState,
  hoursText,
  sanitizeCalendarState,
  type CalendarState,
} from "@/lib/calendar";
import { calendarSummary, simpleSummary, TAX_LABEL } from "@/lib/summary";

const STORAGE_KEY = "alba-receipt:input:v1";
const STORAGE_KEY_CALENDAR = "alba-receipt:calendar:v1";
const STORAGE_KEY_MODE = "alba-receipt:mode:v1";
const STORAGE_KEY_ROLE = "alba-receipt:role:v1";
const STORAGE_KEY_ACCIDENT = "alba-receipt:accident-rate:v1";
const STORAGE_KEY_UNLOCK = "alba-receipt:detail-unlock:v1";

type CalcMode = "calendar" | "simple";

const DEFAULT_INPUT: PayInput = {
  hourlyWage: MIN_WAGE_2026,
  weeklyDays: 3,
  dailyHours: 6,
  breakMinutes: 30,
  useDirectHours: false,
  directWeeklyHours: 0,
  taxType: "freelancer",
  probation: false,
  fiveOrMoreEmployees: true,
  overtimeHours: 0,
  nightHours: 0,
};

const TAX_OPTIONS: { id: TaxType; label: string }[] = [
  { id: "freelancer", label: "3.3%" },
  { id: "insurance", label: "4대보험" },
  { id: "none", label: "공제 없음" },
];

const BREAK_PRESETS = [0, 30, 60];

function sanitize(raw: unknown): PayInput {
  if (!raw || typeof raw !== "object") return DEFAULT_INPUT;
  const src = raw as Record<string, unknown>;
  const num = (key: keyof PayInput, fallback: number) =>
    typeof src[key] === "number" && Number.isFinite(src[key] as number)
      ? (src[key] as number)
      : fallback;
  const bool = (key: keyof PayInput, fallback: boolean) =>
    typeof src[key] === "boolean" ? (src[key] as boolean) : fallback;
  const tax = src.taxType;

  return {
    hourlyWage: Math.max(0, num("hourlyWage", DEFAULT_INPUT.hourlyWage)),
    weeklyDays: Math.min(7, Math.max(1, num("weeklyDays", DEFAULT_INPUT.weeklyDays))),
    dailyHours: Math.min(24, Math.max(0.5, num("dailyHours", DEFAULT_INPUT.dailyHours))),
    breakMinutes: Math.min(600, Math.max(0, num("breakMinutes", DEFAULT_INPUT.breakMinutes))),
    useDirectHours: bool("useDirectHours", DEFAULT_INPUT.useDirectHours),
    directWeeklyHours: Math.min(168, Math.max(0, num("directWeeklyHours", DEFAULT_INPUT.directWeeklyHours))),
    taxType: tax === "freelancer" || tax === "insurance" || tax === "none" ? tax : "freelancer",
    probation: bool("probation", DEFAULT_INPUT.probation),
    fiveOrMoreEmployees: bool("fiveOrMoreEmployees", DEFAULT_INPUT.fiveOrMoreEmployees),
    overtimeHours: Math.min(168, Math.max(0, num("overtimeHours", 0))),
    nightHours: Math.min(168, Math.max(0, num("nightHours", 0))),
  };
}

export default function AlbaReceiptPage() {
  const [role, setRole] = useState<Role>("worker");
  const [mode, setMode] = useState<CalcMode>("calendar");
  const [input, setInput] = useState<PayInput>(DEFAULT_INPUT);
  const [cal, setCal] = useState<CalendarState>(() => defaultCalendarState());
  const [actualPayText, setActualPayText] = useState("");
  const [accidentRate, setAccidentRate] = useState<number>(EMPLOYER_RATES.industrialAccident);
  const [unlocked, setUnlocked] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const loadedRef = useRef(false);

  const result = useMemo(() => calcPay(input), [input]);
  const calInput = useMemo(() => calendarInputOf(cal), [cal]);
  const calendarResult = useMemo(
    () =>
      calcCalendarPay(calInput, {
        hourlyWage: input.hourlyWage,
        probation: input.probation,
        fiveOrMoreEmployees: input.fiveOrMoreEmployees,
        taxType: input.taxType,
      }),
    [calInput, input.hourlyWage, input.probation, input.fiveOrMoreEmployees, input.taxType],
  );
  const summary = useMemo(
    () => (mode === "calendar" ? calendarSummary(calInput, calendarResult) : simpleSummary(input, result)),
    [mode, calInput, calendarResult, input, result],
  );
  const employer = useMemo(
    () => calcEmployerCost(summary.gross, accidentRate),
    [summary.gross, accidentRate],
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setInput(sanitize(JSON.parse(raw)));
      const rawCalendar = window.localStorage.getItem(STORAGE_KEY_CALENDAR);
      if (rawCalendar) setCal(sanitizeCalendarState(JSON.parse(rawCalendar)));
      const rawMode = window.localStorage.getItem(STORAGE_KEY_MODE);
      if (rawMode === "simple" || rawMode === "calendar") setMode(rawMode);
      const rawRole = window.localStorage.getItem(STORAGE_KEY_ROLE);
      if (rawRole === "worker" || rawRole === "owner") setRole(rawRole);
      const rawAccident = window.localStorage.getItem(STORAGE_KEY_ACCIDENT);
      if (rawAccident !== null && rawAccident !== "") {
        const parsedAccident = Number(rawAccident);
        if (Number.isFinite(parsedAccident) && parsedAccident >= 0 && parsedAccident <= 0.5) {
          setAccidentRate(parsedAccident);
        }
      }
      if (window.localStorage.getItem(STORAGE_KEY_UNLOCK) === "1") setUnlocked(true);
    } catch {
      // 저장된 값이 없거나 깨졌으면 기본값을 쓴다
    }
    loadedRef.current = true;
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
    } catch {
      // 저장 실패는 무시한다(사생활 보호 모드 등)
    }
  }, [input]);

  useEffect(() => {
    if (!loadedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY_CALENDAR, JSON.stringify(cal));
    } catch {
      // 저장 실패는 무시한다
    }
  }, [cal]);

  useEffect(() => {
    if (!loadedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY_MODE, mode);
      window.localStorage.setItem(STORAGE_KEY_ROLE, role);
      window.localStorage.setItem(STORAGE_KEY_ACCIDENT, String(accidentRate));
    } catch {
      // 저장 실패는 무시한다
    }
  }, [mode, role, accidentRate]);

  const unlockDetail = () => {
    setUnlocked(true);
    try {
      window.localStorage.setItem(STORAGE_KEY_UNLOCK, "1");
    } catch {
      // 저장 실패는 무시한다
    }
  };

  const update = <K extends keyof PayInput>(key: K, value: PayInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));

  const weeklyHoursLabel = Number.isInteger(result.weeklyHours)
    ? String(result.weeklyHours)
    : result.weeklyHours.toFixed(1);
  const belowMinimum = input.hourlyWage > 0 && input.hourlyWage < MIN_WAGE_2026;
  const showBreakWarning = !input.useDirectHours && input.dailyHours >= 4 && input.breakMinutes < 30;
  const showBreakStrongWarning =
    !input.useDirectHours && input.dailyHours >= 8 && input.breakMinutes < 60;

  const heroAmount = role === "owner" ? employer.totalCost : summary.net;
  const heroLabel = role === "owner" ? "이번 달 총인건비" : "이번 달 예상 실수령액";
  const periodChip =
    mode === "calendar" ? `${summary.periodLabel}` : `월 환산 ${WEEKS_PER_MONTH.toFixed(2)}주`;
  const scheduleChip =
    mode === "calendar"
      ? `근무 ${calendarResult.workDays}일 · ${hoursText(calendarResult.baseHours)}시간`
      : `주 ${weeklyHoursLabel}시간`;

  return (
    <main className="mx-auto w-full max-w-md pb-36">
      <header className="sticky top-0 z-30 border-b border-grey-200/70 bg-canvas/95 backdrop-blur">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-[13px]"
            >
              🧾
            </span>
            <span className="text-[15px] font-bold text-ink">알바영수증</span>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-muted ring-1 ring-grey-200">
            2026 최저 {won(MIN_WAGE_2026)}원
          </span>
        </div>
      </header>

      <div className="px-4 pt-3">
        {/* 알바생 / 사장님 전환 */}
        <Segmented<Role>
          value={role}
          ariaLabel="계산 모드"
          variant="solid"
          onChange={setRole}
          options={[
            { id: "worker", label: "알바생", sub: "실수령액" },
            { id: "owner", label: "사장님", sub: "총인건비" },
          ]}
        />

        {/* 이번 달 금액 */}
        <section className="mt-3 rounded-2xl bg-white p-5 shadow-card">
          <p className="text-[13px] font-semibold text-ink-muted">{heroLabel}</p>
          <p className="tnum mt-1 flex items-baseline gap-1 text-ink">
            <span className="text-[34px] font-bold leading-none tracking-tight">
              {won(heroAmount)}
            </span>
            <span className="text-[18px] font-semibold">원</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-lg bg-grey-100 px-2.5 py-1 text-[11px] font-semibold text-ink-2">
              {periodChip}
            </span>
            <span className="rounded-lg bg-grey-100 px-2.5 py-1 text-[11px] font-semibold text-ink-2">
              {scheduleChip}
            </span>
            <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
              {role === "owner" ? "사업주 부담 포함" : TAX_LABEL[input.taxType]}
            </span>
          </div>
          <div className="mt-3 border-t border-grey-100 pt-3 text-[12px] leading-relaxed text-ink-muted">
            {role === "owner" ? (
              <>
                지급 급여 <b className="font-bold text-ink-2">{won(employer.payroll)}원</b> + 사업주
                4대보험{" "}
                <b className="font-bold text-ink-2">{won(employer.totalContribution)}원</b>
              </>
            ) : (
              <>
                세전 <b className="font-bold text-ink-2">{won(summary.gross)}원</b> · 공제{" "}
                <b className="font-bold text-ink-2">{won(summary.totalDeduction)}원</b>
              </>
            )}
          </div>
        </section>

        {/* 계산 방식 */}
        <div className="mt-3">
          <Segmented<CalcMode>
            value={mode}
            ariaLabel="계산 방식"
            onChange={setMode}
            options={[
              { id: "calendar", label: "달력으로 계산", sub: "날짜별 정확" },
              { id: "simple", label: "평균으로 계산", sub: "4.345주" },
            ]}
          />
        </div>

        {/* 달력 */}
        {mode === "calendar" ? (
          <div className="mt-3">
            <CalendarPanel state={cal} onChange={setCal} result={calendarResult} wage={input.hourlyWage} />
          </div>
        ) : null}

        {/* 급여 조건 */}
        <section className="mt-3 rounded-2xl bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-ink">급여 조건</h2>
            <button
              type="button"
              onClick={() => {
                setInput(DEFAULT_INPUT);
                setCal(defaultCalendarState());
                setActualPayText("");
              }}
              className="rounded-lg bg-grey-100 px-2.5 py-1.5 text-[11px] font-semibold text-ink-muted"
            >
              초기화
            </button>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="hourly-wage" className="text-[13px] font-semibold text-ink-2">
                시급
              </label>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => update("hourlyWage", MIN_WAGE_2026)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    input.hourlyWage === MIN_WAGE_2026
                      ? "bg-brand text-white"
                      : "bg-grey-100 text-ink-muted"
                  }`}
                >
                  2026 · {won(MIN_WAGE_2026)}
                </button>
                <button
                  type="button"
                  onClick={() => update("hourlyWage", MIN_WAGE_2027)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                    input.hourlyWage === MIN_WAGE_2027
                      ? "bg-brand text-white"
                      : "bg-grey-100 text-ink-muted"
                  }`}
                >
                  2027 · {won(MIN_WAGE_2027)}
                </button>
              </div>
            </div>

            <WonInput
              value={input.hourlyWage}
              onChange={(next) => update("hourlyWage", next)}
              ariaLabel="시급"
              placeholder={won(MIN_WAGE_2026)}
            />

            {belowMinimum ? (
              <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-700">
                2026년 최저임금 {won(MIN_WAGE_2026)}원보다 {won(MIN_WAGE_2026 - input.hourlyWage)}
                원 낮아요. 최저임금 미달이면 1350에 상담할 수 있어요.
              </p>
            ) : null}
          </div>

          {/* 평균 계산일 때만 근무시간을 직접 입력 */}
          {mode === "simple" ? (
            <>
              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-ink-2">근무 시간</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (input.useDirectHours) {
                        update("useDirectHours", false);
                        return;
                      }
                      setInput((prev) => ({
                        ...prev,
                        useDirectHours: true,
                        directWeeklyHours: calcWeeklyHours(prev),
                      }));
                    }}
                    className="text-[11px] font-semibold text-brand"
                  >
                    {input.useDirectHours ? "일수 × 시간으로 입력" : "주당 총 시간 직접입력"}
                  </button>
                </div>

                {input.useDirectHours ? (
                  <div>
                    <NumericInput
                      value={input.directWeeklyHours}
                      onChange={(next) => update("directWeeklyHours", next)}
                      suffix="시간/주"
                      ariaLabel="주당 총 근무시간"
                      placeholder="예: 18"
                      max={168}
                      step={0.5}
                    />
                    <p className="mt-1.5 text-[10px] text-ink-faint">
                      휴게시간을 뺀 실제 근무시간을 넣어 주세요.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Stepper
                      label="주 근무일수"
                      valueLabel={`${input.weeklyDays}일`}
                      ariaLabel="주 근무일수"
                      onDecrease={() => update("weeklyDays", Math.max(1, input.weeklyDays - 1))}
                      onIncrease={() => update("weeklyDays", Math.min(7, input.weeklyDays + 1))}
                      disableDecrease={input.weeklyDays <= 1}
                      disableIncrease={input.weeklyDays >= 7}
                    />
                    <Stepper
                      label="하루 근무시간"
                      valueLabel={`${input.dailyHours}시간`}
                      ariaLabel="하루 근무시간"
                      onDecrease={() =>
                        update("dailyHours", Math.max(0.5, Math.round((input.dailyHours - 0.5) * 2) / 2))
                      }
                      onIncrease={() =>
                        update("dailyHours", Math.min(24, Math.round((input.dailyHours + 0.5) * 2) / 2))
                      }
                      disableDecrease={input.dailyHours <= 0.5}
                      disableIncrease={input.dailyHours >= 24}
                    />
                  </div>
                )}
              </div>

              {!input.useDirectHours ? (
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-ink-2">하루 휴게시간 (무급)</span>
                    <span className="text-[10px] text-ink-faint">근무시간에서 자동 제외</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {BREAK_PRESETS.map((minutes) => (
                      <button
                        key={minutes}
                        type="button"
                        onClick={() => update("breakMinutes", minutes)}
                        className={`flex-1 rounded-xl py-2 text-[12px] font-bold transition ${
                          input.breakMinutes === minutes
                            ? "bg-brand text-white"
                            : "bg-grey-100 text-ink-muted"
                        }`}
                      >
                        {minutes === 0 ? "없음" : `${minutes}분`}
                      </button>
                    ))}
                    <div className="relative w-[84px] shrink-0">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={600}
                        step={10}
                        aria-label="휴게시간 직접 입력(분)"
                        placeholder="0"
                        value={
                          BREAK_PRESETS.includes(input.breakMinutes) || input.breakMinutes === 0
                            ? ""
                            : String(input.breakMinutes)
                        }
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          update(
                            "breakMinutes",
                            Number.isFinite(value) ? Math.min(600, Math.max(0, value)) : 0,
                          );
                        }}
                        className="tnum w-full rounded-xl border border-transparent bg-grey-100 py-2 pl-2 pr-6 text-right text-[12px] font-bold text-ink focus:border-brand focus:bg-white focus:outline-none"
                      />
                      <span className="pointer-events-none absolute right-1.5 top-2 text-[10px] text-ink-faint">
                        분
                      </span>
                    </div>
                  </div>

                  {showBreakWarning ? (
                    <p
                      className={`mt-1.5 rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed ${
                        showBreakStrongWarning ? "bg-negative/5 text-negative" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {showBreakStrongWarning
                        ? "8시간 이상 근무면 1시간 이상 휴게를 줘야 해요(근로기준법 제54조)."
                        : "4시간 이상 근무면 30분 이상 휴게를 줘야 해요(근로기준법 제54조)."}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <details className="group mt-3 rounded-2xl bg-grey-50 px-3.5 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[12px] font-bold text-ink-2 [&::-webkit-details-marker]:hidden">
                  <span>
                    연장 · 야간 근무 (선택)
                    {input.overtimeHours > 0 || input.nightHours > 0 ? (
                      <span className="ml-1.5 rounded-md bg-brand px-1.5 py-0.5 text-[9px] font-bold text-white">
                        반영됨
                      </span>
                    ) : null}
                  </span>
                  <span aria-hidden="true" className="text-[11px] text-ink-faint transition group-open:rotate-180">
                    ▾
                  </span>
                </summary>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div>
                    <span className="mb-1 block text-[11px] text-ink-muted">주 연장근로</span>
                    <NumericInput
                      value={input.overtimeHours}
                      onChange={(next) => update("overtimeHours", next)}
                      suffix="h"
                      ariaLabel="주 연장근로시간"
                      placeholder="0"
                      max={168}
                      step={0.5}
                    />
                  </div>
                  <div>
                    <span className="mb-1 block text-[11px] text-ink-muted">주 야간근로</span>
                    <NumericInput
                      value={input.nightHours}
                      onChange={(next) => update("nightHours", next)}
                      suffix="h"
                      ariaLabel="주 야간근로시간"
                      placeholder="0"
                      max={168}
                      step={0.5}
                    />
                  </div>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
                  야간은 22:00~06:00 근무 시간이에요. 근무 시간에 포함된 것으로 보고 가산분만 더해요.
                </p>
              </details>
            </>
          ) : (
            <p className="mt-3 rounded-xl bg-grey-50 px-3 py-2 text-[10px] leading-relaxed text-ink-faint">
              근무일과 시간은 위 달력에서 정해요. 연장·야간·결근은 날짜를 눌러 넣을 수 있어요.
            </p>
          )}

          {/* 공제 방식 */}
          <div className="mt-5">
            <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">공제 방식</span>
            <div className="grid grid-cols-3 gap-1.5">
              {TAX_OPTIONS.map((option) => {
                const active = input.taxType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => update("taxType", option.id)}
                    aria-pressed={active}
                    className={`rounded-xl py-2.5 text-center text-[12px] font-bold transition ${
                      active ? "bg-brand text-white" : "bg-grey-100 text-ink-muted"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 토글 */}
          <div className="mt-2 divide-y divide-grey-100">
            <ToggleRow
              label="수습기간 (시급 90%)"
              description="1년 이상 계약 + 수습 시작 3개월 이내만 인정돼요. 단순노무직은 제외예요."
              checked={input.probation}
              onChange={(next) => update("probation", next)}
            />
            <ToggleRow
              label="5인 이상 사업장"
              description={
                input.fiveOrMoreEmployees
                  ? "연장·야간 근로에 50% 가산수당을 반영해요."
                  : "5인 미만은 연장·야간 가산 의무가 없어요. 최저임금·주휴수당은 그대로 적용돼요."
              }
              checked={input.fiveOrMoreEmployees}
              onChange={(next) => update("fiveOrMoreEmployees", next)}
            />
          </div>
        </section>

        {/* 3.3% vs 4대보험 */}
        <div className="mt-3">
          <ComparisonCard
            gross={summary.gross}
            taxType={input.taxType}
            onSelect={(next) => update("taxType", next)}
          />
        </div>

        {/* 사장님 총인건비 */}
        {role === "owner" ? (
          <div className="mt-3">
            <OwnerCostCard
              summary={summary}
              employer={employer}
              workerNet={summary.net}
              accidentRate={accidentRate}
              onAccidentRateChange={setAccidentRate}
            />
          </div>
        ) : null}

        <div className="mt-3">
          <Faq />
        </div>

        <p className="mt-4 px-2 text-center text-[10px] leading-relaxed text-ink-faint">
          참고용 계산기이며 법적 효력이 없어요. 입력한 값은 서버로 전송되지 않고 이 브라우저에만
          저장돼요.
        </p>
      </div>

      {/* 하단 고정 요약 · CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-grey-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-ink-muted">
              {role === "owner" ? "총인건비" : "실수령액"}
            </p>
            <p className="tnum truncate text-[17px] font-bold leading-tight text-ink">
              {won(heroAmount)}원
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="ml-auto shrink-0 rounded-xl bg-brand px-5 py-3 text-[14px] font-bold text-white transition active:scale-[0.98]"
          >
            {role === "owner" ? "인건비 상세" : "상세 리포트"}
          </button>
        </div>
      </div>

      <DetailSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        unlocked={unlocked}
        onUnlock={unlockDetail}
        role={role}
        summary={summary}
        employer={employer}
        workerNet={summary.net}
        actualText={actualPayText}
        onActualTextChange={setActualPayText}
      />
    </main>
  );
}
