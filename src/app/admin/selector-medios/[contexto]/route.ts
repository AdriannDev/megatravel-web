import { handlePickerImageUpload } from "../../../../lib/media/picker";

/** Spec 018 B7 and R7: image upload of the media picker in Banners and Tours; the context fixes folder and permission. */
export async function POST(request: Request, { params }: { params: Promise<{ contexto: string }> }) {
  const { contexto } = await params;
  return handlePickerImageUpload(contexto, request);
}
