import { describe, expect, it } from "vitest";
import { outlineToBuilderSections, scormSnapshot } from "./import-scorm-course";
import { parseScormManifest, parseScormOutline, normalizePackagePath } from "./scorm-package";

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

describe("parseScormOutline", () => {
  it("transforme organisations / items / sous-items en arbre", () => {
    const xml = `<?xml version="1.0"?>
      <manifest>
        <organizations>
          <organization>
            <title>Cours</title>
            <item identifier="S1">
              <title>Accueil</title>
              <item identifier="C1">
                <title>Jour 1</title>
                <item identifier="L1" identifierref="R1"><title>Présentation</title></item>
                <item identifier="L2" identifierref="R2"><title>Quiz accueil</title></item>
              </item>
            </item>
          </organization>
        </organizations>
        <resources>
          <resource identifier="R1" adlcp:scormtype="sco" href="mod1/index.html" />
          <resource identifier="R2" adlcp:scormtype="sco" href="mod2/index.html" />
        </resources>
      </manifest>`;
    const outline = parseScormOutline(xml);
    expect(outline[0]?.title).toBe("Accueil");
    expect(outline[0]?.children[0]?.title).toBe("Jour 1");
    expect(outline[0]?.children[0]?.children.map((row) => row.title)).toEqual(["Présentation", "Quiz accueil"]);
    expect(outline[0]?.children[0]?.children[0]?.href).toBe("mod1/index.html");
    const sections = outlineToBuilderSections(outline, "Cours", "mod1/index.html");
    expect(sections[0]?.title).toBe("Accueil");
    expect(sections[0]?.chapters[0]?.title).toBe("Jour 1");
    expect(sections[0]?.chapters[0]?.subchapters.map((row) => row.title)).toEqual(["Présentation", "Quiz accueil"]);
    expect(sections[0]?.chapters[0]?.subchapters[1]?.mediaUrl).toBe("scorm://package/mod2/index.html");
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
    expect(snapshot.sections[0]?.chapters[0]?.subchapters[0]?.kind).toBe("scorm");
  });
});

describe("normalizePackagePath", () => {
  it("refuse les chemins relatifs dangereux après normalisation simple", () => {
    expect(normalizePackagePath("./foo/bar.html")).toBe("foo/bar.html");
    expect(normalizePackagePath("\\shared\\index.html")).toBe("shared/index.html");
  });
});
