import { AccountPage, accountMetadata } from "@/components/pages/account";

export const metadata = accountMetadata("en");

export default function Page() {
  return <AccountPage lang="en" />;
}
