import { HomePage, homeMetadata } from "@/components/pages/home";

export const metadata = homeMetadata("zh");

export default function Page() {
  return <HomePage lang="zh" />;
}
