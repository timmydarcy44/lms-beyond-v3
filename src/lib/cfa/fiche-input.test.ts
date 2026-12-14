import { describe, expect, it } from "vitest";
import { parseInput, documentUploadSchema, resolveCfaDocumentMime } from "./fiche-input";

describe("resolveCfaDocumentMime", () => {
  it("normalise image/jpg et un PDF sans type", () => {
    expect(resolveCfaDocumentMime("cni.jpg", "image/jpg")).toBe("image/jpeg");
    expect(resolveCfaDocumentMime("CV Ines.pdf", "")).toBe("application/pdf");
    expect(resolveCfaDocumentMime("identite.HEIC", "application/octet-stream")).toBe("image/heic");
    expect(resolveCfaDocumentMime("cv.docx", "")).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
  });

  it("reconnaît un PDF même si le navigateur envoie text/plain", () => {
    expect(resolveCfaDocumentMime("CNI Ines.pdf", "text/plain")).toBe("application/pdf");
    expect(resolveCfaDocumentMime("cv.PDF", "application/x-download")).toBe("application/pdf");
  });
});

describe("documentUploadSchema", () => {
  const base = {
    id: "00000000-0000-4000-8000-000000000001",
    label: "Pièce d'identité",
    kind: "identity",
    fileName: "cni.jpg",
    fileSize: 120_000,
    fileType: "image/jpeg",
  };

  it("accepte un JPEG et un Word", () => {
    expect(parseInput(documentUploadSchema, base).ok).toBe(true);
    expect(
      parseInput(documentUploadSchema, {
        ...base,
        kind: "cv",
        fileName: "cv.docx",
        fileType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }).ok,
    ).toBe(true);
  });

  it("refuse un type inconnu", () => {
    const parsed = parseInput(documentUploadSchema, { ...base, fileType: "text/plain" });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toMatch(/Formats acceptés/);
  });
});
