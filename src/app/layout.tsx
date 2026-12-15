import type { Metadata, Viewport } from "next";
import "./globals.css";
import { FAQ_ITEMS, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/faq";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "알바영수증",
    "알바 급여 계산기",
    "2026 최저시급",
    "최저임금 10320",
    "주휴수당 계산기",
    "달력 급여 계산기",
    "알바 월급 계산",
    "4대보험 계산",
    "실수령액 계산기",
    "알바 세금 3.3%",
    "야간수당",
    "사장님 총인건비",
    "4대보험 사업주 부담",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  category: "finance",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#F2F4F6",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web",
      inLanguage: "ko-KR",
      description: SITE_DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
      featureList: [
        "2026년 최저시급 10,320원 기준 시급 계산",
        "주휴수당 자동 계산(주 15시간 이상)",
        "실제 달력·요일별 근무 스케줄 계산",
        "결근·대타·연장·야간 날짜별 반영",
        "4대보험 9.7% · 3.3% 원천징수 공제 반영",
        "휴게시간·연장·야간 50% 가산 반영",
        "실제 입금액과 예상 실수령액 차액 확인",
        "3.3% 원천징수 · 4대보험 · 공제 없음 실수령액 비교",
        "사장님 총인건비(사업주 4대보험 부담) 계산",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
