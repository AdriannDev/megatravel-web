import { AdminDialog } from "../../../../../_ui/dialog";
import { SafeImage } from "../../../../../_ui/safe-image";

export function renderAttachmentDialog(image: { name: string; url: string }, onClose: () => void) {
  return (
    <AdminDialog title={image.name} size="xl" onClose={onClose}>
      <SafeImage src={image.url} alt={image.name} className="max-h-[72vh] w-full bg-mt-blue-soft object-contain" />
    </AdminDialog>
  );
}
