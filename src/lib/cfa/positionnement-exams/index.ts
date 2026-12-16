import type { PositionnementExam } from "@/lib/cfa/positionnement-exam";
import type { PositionnementTitre } from "@/lib/cfa/positionnement-exam";
import { MEM_EXAM } from "./mem";
import { NTC_EXAM } from "./ntc";
import { RDC_EXAM } from "./rdc";
import { REM_EXAM } from "./rem";
import { RPMS_EXAM } from "./rpms";
import { SAMA_EXAM } from "./sama";

export const POSITIONNEMENT_EXAMS: Record<PositionnementTitre, PositionnementExam> = {
  ntc: NTC_EXAM,
  mem: MEM_EXAM,
  rem: REM_EXAM,
  rdc: RDC_EXAM,
  rpms: RPMS_EXAM,
  sama: SAMA_EXAM,
};
