import { TutorFileView } from "./tutor-file-view";

export default async function CfaTutorFilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TutorFileView id={id} />;
}
