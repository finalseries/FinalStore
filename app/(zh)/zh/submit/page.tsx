import { SubmitPage, submitMetadata } from "@/components/pages/submit";

export const metadata = submitMetadata("zh");

export default function Page() {
  return <SubmitPage lang="zh" />;
}
