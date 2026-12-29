import { SubmitPage, submitMetadata } from "@/components/pages/submit";

export const metadata = submitMetadata("en");

export default function Page() {
  return <SubmitPage lang="en" />;
}
