import { AccountPage, accountMetadata } from "@/components/pages/account";

export const metadata = accountMetadata("zh");

export default function Page() {
  return <AccountPage lang="zh" />;
}
