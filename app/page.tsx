import type { Metadata } from "next";
import { HomeRedirect } from "@/components/home/home-redirect";

export const metadata: Metadata = {
  title: "Бланк — готові юридичні документи",
  robots: { index: false, follow: true },
};

export default function RootPage() {
  return <HomeRedirect />;
}
