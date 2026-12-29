import { SelfHostedPage, selfHostedMetadata } from "@/components/pages/self-hosted";

export const metadata = selfHostedMetadata("en");

export default function Page() {
  return <SelfHostedPage lang="en" />;
}
