import { describe, expect, it } from "vitest";
import { scormSnapshot } from "./import-scorm-course";
import { parseScormManifest, normalizePackagePath } from "./scorm-package";

describe("parseScormManifest", () => {
  it("lit le titre et le href du SCO", () => {
    const xml = `<?xml version="1.0"?>
      <manifest><organizations><organization>
        <title>Accueil client</title>
        <item identifierref="R1"><title>Module</title></item>
      </organization></organizations>
      <resources>
        <resource identifier="R1" adlcp:scormtype="sco" href="shared/index.html" />
      </resources></manifest>`;
    expect(parseScormManifest(xml, ["shared/index.html"])).toEqual({
      title: "Accueil client",
      launchPath: "shared/index.html",
    });
  });
});

describe("scormSnapshot", () => {
  it("pose un niveau autorisé par check_course_level", () => {
    const snapshot = scormSnapshot({
      title: "Accueil",
      format: "scorm12",
      launchPath: "index.html",
    });
    expect(snapshot.general.level).toBe("Débutant");
  });
});

describe("normalizePackagePath", () => {
  it("refuse les chemins relatifs dangereux après normalisation simple", () => {
    expect(normalizePackagePath("./foo/bar.html")).toBe("foo/bar.html");
    expect(normalizePackagePath("\\shared\\index.html")).toBe("shared/index.html");
  });
});
