"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/** Masque l’image si le fichier n’existe pas encore, pour ne pas afficher l’attribut alt. */
export default function PhotoMasquee(props: ImageProps) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return <Image {...props} onError={() => setVisible(false)} />;
}
