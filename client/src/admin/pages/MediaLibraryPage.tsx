import { PageHeader } from "../components/AdminLayout";
import { Card } from "../components/fields";
import { MediaLibraryGrid } from "../components/MediaPicker";

export default function MediaLibraryPage() {
  return (
    <div>
      <PageHeader title="Media Library" description="All uploaded images and files. Uploads go to the active storage provider; each file remembers where it lives." />
      <Card className="p-5"><MediaLibraryGrid imagesOnly={false} /></Card>
    </div>
  );
}
