/**
 * 앱인토스 인앱 광고 자리 — 광고 SDK를 붙이기 전에도 화면 흐름이 그대로 동작하도록 분리한 모듈.
 *
 * 지금 상태
 *  - 광고 그룹 ID가 없으면 광고를 요청하지 않고 `unavailable`을 돌려준다.
 *  - 상세 리포트는 '짧은 광고를 본 뒤 볼 수 있다'는 사전 안내를 한 번 확인하면
 *    다시 안내 없이 열린다(앱인토스 UX 가이드: 사전 고지 + 1회 확인).
 *
 * 앱인토스 SDK 연결 순서
 *  1. 앱인토스 콘솔 > 광고 > 리워드 광고에서 그룹 ID 발급
 *  2. Vercel 환경변수 `NEXT_PUBLIC_TOSS_AD_GROUP_ID` 에 그룹 ID 입력
 *  3. 리워드 광고 호출부(loadRewardedAd / showRewardedAd)만 아래 TODO에 SDK 코드로 연결
 */

export const AD_GROUP_ID = process.env.NEXT_PUBLIC_TOSS_AD_GROUP_ID ?? "";

export const AD_NOTICE_TITLE = "짧은 광고를 본 뒤 상세 리포트를 바로 확인할 수 있어요";
export const AD_NOTICE_LEAD =
  "달력 입력과 이번 달 예상 금액은 광고 없이 언제든지 바로 볼 수 있어요.";

export const AD_NOTICE_ITEMS = [
  "공제 항목별 금액과 주휴수당 주별 판정",
  "영수증 · 사장님 확인 문구 복사",
  "실제 입금액과 비교하기",
];

export type AdStatus = "shown" | "dismissed" | "unavailable";

export interface AdResult {
  status: AdStatus;
  /** 사용자에게 보여줄 안내 문구가 필요할 때 */
  message?: string;
}

/** 앱인토스 웹뷰가 주입하는 리워드 광고 브리지(연결 전에는 비어 있다) */
interface TossAdBridge {
  load?: (groupId: string) => Promise<unknown> | unknown;
  show?: (groupId: string) => Promise<"shown" | "dismissed" | "error"> | "shown" | "dismissed" | "error";
}

function bridge(): TossAdBridge | null {
  if (typeof window === "undefined") return null;
  const holder = window as unknown as { __tossRewardedAd?: TossAdBridge };
  return holder.__tossRewardedAd ?? null;
}

/** 광고를 실제로 재생할 수 있는 환경인지 */
export function adSdkAvailable(): boolean {
  return Boolean(AD_GROUP_ID) && bridge() !== null;
}

/**
 * 리워드 광고를 재생한다.
 * SDK가 없으면 `unavailable` — 이때는 상세 리포트를 바로 열어 사용자를 막지 않는다.
 */
export async function showRewardedAd(groupId: string = AD_GROUP_ID): Promise<AdResult> {
  const sdk = bridge();
  if (!groupId || !sdk) {
    return { status: "unavailable" };
  }

  try {
    // TODO(앱인토스): 발급받은 광고 그룹 ID로 리워드 광고를 로드·재생한다.
    if (typeof sdk.load === "function") await sdk.load(groupId);
    const result = typeof sdk.show === "function" ? await sdk.show(groupId) : "error";
    if (result === "shown") return { status: "shown" };
    if (result === "dismissed") {
      return { status: "dismissed", message: "광고를 끝까지 봐야 상세 리포트가 열려요." };
    }
    return { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}
