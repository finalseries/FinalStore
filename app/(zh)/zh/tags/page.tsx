import { TagsPage, tagsMetadata } from "@/components/pages/tags";

export const metadata = tagsMetadata("zh");

export default function Page() {
  return <TagsPage lang="zh" />;
}
