import test from "node:test";
import assert from "node:assert/strict";

import {
  calcEmployerCost,
  calcNetScenarios,
  EMPLOYER_BASE_RATE,
  EMPLOYER_RATES,
  EMPLOYER_TOTAL_RATE,
  FREELANCER_INCOME_TAX_RATE,
  FREELANCER_LOCAL_TAX_RATE,
  INSURANCE_TOTAL_RATE,
  INDUSTRIAL_ACCIDENT_PRESETS,
  MIN_WAGE_2026,
  MIN_WAGE_2026_MONTHLY,
} from "../src/lib/pay.ts";
import { buildEmployerText, calendarSummary } from "../src/lib/summary.ts";
import { calcCalendarPay } from "../src/lib/calendar.ts";

test("3.3% / 4대보험 / 공제 없음 실수령액을 나란히 계산한다", () => {
  const gross = 2_000_000;
  const rows = calcNetScenarios(gross);
  assert.equal(rows.length, 3);

  const byId = Object.fromEntries(rows.map((row) => [row.id, row]));
  assert.equal(byId.none.net, gross);
  assert.equal(byId.none.deduction, 0);
  assert.equal(byId.none.diffVsInsurance, gross - byId.insurance.net);

  const insuredDeduction = Math.round(gross * INSURANCE_TOTAL_RATE);
  assert.ok(Math.abs(byId.insurance.deduction - insuredDeduction) < 4);
  assert.equal(byId.insurance.net, gross - byId.insurance.deduction);
  assert.equal(byId.insurance.diffVsInsurance, 0);

  const freelancerDeduction =
    Math.round(gross * FREELANCER_INCOME_TAX_RATE) + Math.round(gross * FREELANCER_LOCAL_TAX_RATE);
  assert.equal(byId.freelancer.deduction, freelancerDeduction);
  assert.equal(byId.freelancer.net, gross - freelancerDeduction);
  assert.equal(byId.freelancer.diffVsInsurance, byId.freelancer.net - byId.insurance.net);

  // 4대보험(9.717%)이 3.3%보다 많이 떼이므로 실수령액은 3.3%가 더 많다
  assert.ok(byId.freelancer.net > byId.insurance.net);
  assert.ok(byId.none.net > byId.freelancer.net);
  assert.ok(Math.abs(byId.freelancer.ratePercent - 3.3) < 1e-9);
});

test("2026년 사업주 요율: 국민연금 4.75% + 건강 3.595% + 장기요양 + 고용 1.15% = 9.9674%", () => {
  assert.equal(EMPLOYER_RATES.pension, 0.0475);
  assert.equal(EMPLOYER_RATES.health, 0.03595);
  assert.ok(Math.abs(EMPLOYER_RATES.longTermCare - 0.03595 * 0.1314) < 1e-12);
  assert.equal(EMPLOYER_RATES.employment, 0.009);
  assert.equal(EMPLOYER_RATES.employmentStability, 0.0025);
  assert.ok(Math.abs(EMPLOYER_BASE_RATE - 0.099674) < 1e-6, `기본 부담률 ${EMPLOYER_BASE_RATE}`);
  assert.ok(Math.abs(EMPLOYER_TOTAL_RATE - 0.108274) < 1e-6, `총 부담률 ${EMPLOYER_TOTAL_RATE}`);

  // 산재를 뺀 사업주 부담은 근로자 부담(9.717%)보다 고용안정 0.25%만큼 크다
  assert.ok(Math.abs(EMPLOYER_BASE_RATE - INSURANCE_TOTAL_RATE - 0.0025) < 1e-9);
});

test("사장님 총인건비 = 지급 급여 + 사업주 4대보험 항목별 합계", () => {
  const payroll = MIN_WAGE_2026_MONTHLY; // 2,156,880원
  const cost = calcEmployerCost(payroll);

  assert.equal(cost.payroll, payroll);
  assert.equal(cost.lines.length, 6);

  const byKey = Object.fromEntries(cost.lines.map((line) => [line.key, line.amount]));
  assert.equal(byKey.pension, Math.round(payroll * 0.0475));
  assert.equal(byKey.health, Math.round(payroll * 0.03595));
  assert.equal(byKey.longTermCare, Math.round(payroll * 0.03595 * 0.1314));
  assert.equal(byKey.employment, Math.round(payroll * 0.009));
  assert.equal(byKey.employmentStability, Math.round(payroll * 0.0025));
  assert.equal(byKey.industrialAccident, Math.round(payroll * 0.0086));

  const sum = cost.lines.reduce((total, line) => total + line.amount, 0);
  assert.equal(cost.totalContribution, sum);
  assert.equal(cost.totalCost, payroll + sum);
  assert.ok(Math.abs(cost.contributionRate - sum / payroll) < 1e-12);
  assert.ok(cost.contributionRate > 0.108 && cost.contributionRate < 0.109);
  assert.ok(cost.totalCost > payroll);
});

test("업종별 산재보험료율을 바꾸면 총인건비가 달라진다", () => {
  const payroll = 2_000_000;
  const food = calcEmployerCost(payroll, INDUSTRIAL_ACCIDENT_PRESETS[0].rate);
  const service = calcEmployerCost(payroll, INDUSTRIAL_ACCIDENT_PRESETS[1].rate);

  assert.equal(food.industrialAccidentRate, 0.0086);
  assert.equal(service.industrialAccidentRate, 0.0066);
  assert.equal(
    food.totalContribution - service.totalContribution,
    Math.round(payroll * 0.0086) - Math.round(payroll * 0.0066),
  );
  assert.ok(food.totalCost > service.totalCost);

  // 비정상 요율은 0~50%로 보정된다
  assert.equal(calcEmployerCost(payroll, -1).totalContribution, calcEmployerCost(payroll, 0).totalContribution);
});

test("급여가 0이면 사업주 부담도 0", () => {
  const cost = calcEmployerCost(0);
  assert.equal(cost.totalContribution, 0);
  assert.equal(cost.totalCost, 0);
  assert.equal(cost.contributionRate, 0);
});

test("사장님 모드 명세 문구에 급여·사업주 부담·총인건비가 들어간다", () => {
  const input = {
    year: 2026,
    month: 11,
    hoursIncludeBreak: false,
    breakMinutes: 0,
    rules: [0, 1, 2, 3, 4, 5, 6].map((weekday) =>
      weekday >= 1 && weekday <= 5 ? { work: true, hours: 8 } : { work: false, hours: 0 },
    ),
    overrides: {},
  };
  const result = calcCalendarPay(input, {
    hourlyWage: MIN_WAGE_2026,
    probation: false,
    fiveOrMoreEmployees: true,
    taxType: "freelancer",
  });
  const summary = calendarSummary(input, result);
  const cost = calcEmployerCost(summary.gross);
  const text = buildEmployerText(summary, cost, summary.net);

  assert.ok(text.includes("2026년 11월 달력"));
  assert.ok(text.includes("지급 급여 합계"));
  assert.ok(text.includes("국민연금 (4.75%)"));
  assert.ok(text.includes("산재보험"));
  assert.ok(text.includes("월 총인건비"));
  assert.ok(text.includes("알바생 예상 실수령액"));
  assert.ok(text.includes(cost.totalCost.toLocaleString("ko-KR")));
});
