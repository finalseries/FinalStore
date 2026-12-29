import { SelfHostedPage, selfHostedMetadata } from "@/components/pages/self-hosted";

export const metadata = selfHostedMetadata("zh");

export default function Page() {
  return <SelfHostedPage lang="zh" />;
}
