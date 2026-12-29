import { TagsPage, tagsMetadata } from "@/components/pages/tags";

export const metadata = tagsMetadata("en");

export default function Page() {
  return <TagsPage lang="en" />;
}
