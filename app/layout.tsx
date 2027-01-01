import "./globals.css";

export const metadata = { title: "채팅방 분석기" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
