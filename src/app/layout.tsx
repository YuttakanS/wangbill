import type { Metadata, Viewport } from "next";
import { Archivo_Black, Noto_Sans_Thai, Space_Mono, Work_Sans } from "next/font/google";
import "./globals.css";

const archivoBlack = Archivo_Black({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-archivo-black",
  display: "swap",
});

const workSans = Work_Sans({
  subsets: ["latin"],
  variable: "--font-work-sans",
  display: "swap",
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-space-mono",
  display: "swap",
});

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  variable: "--font-noto-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Wangbill · ดูค่าสมาชิกรายเดือนและวันตัดบัตร",
  description: "สรุปค่าสมาชิกต่อเดือน ต่อปี และวันที่จะถูกเรียกเก็บครั้งถัดไป",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      className={`${archivoBlack.variable} ${workSans.variable} ${spaceMono.variable} ${notoSansThai.variable} h-full`}
    >
      <body className="min-h-full bg-white font-sans text-base leading-[1.6] text-black">
        {children}
        {modal}
      </body>
    </html>
  );
}
