import { Camera } from "lucide-react";
import { Placeholder } from "./media";

/** Section 8 «Experiencias de pasajeros»: photos of the Pasajeros folder arrive with the Biblioteca Visual (spec 010, D2). */
export default function Block8() {
  return <Placeholder icon={<Camera className="size-4" aria-hidden="true" />} title="Fotos de pasajeros"
    text="Llega con la Biblioteca Visual (spec 010): se elegirán de la carpeta Pasajeros." />;
}
