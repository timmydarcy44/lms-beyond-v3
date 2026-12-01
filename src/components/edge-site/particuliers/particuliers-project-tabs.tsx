"use client";

import Link from "next/link";

import { HubVerticalTabs } from "@/components/edge-site/hub/hub-vertical-tabs";
import {
  PARTICULIERS_PROJECTS,
  type ParticuliersProject,
} from "@/lib/particuliers/particuliers-hub";

function ProjectPanel({
  project,
  courses,
  parcoursHref,
  compact,
}: {
  project: ParticuliersProject;
  courses: Array<{ title: string; href: string }>;
  parcoursHref: string;
  compact?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden bg-[#070C1C] ${compact ? "rounded-[22px]" : "h-full"}`}>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 72% 58% at 50% 18%, ${project.color}4D 0%, transparent 68%)` }}
        aria-hidden
      />
      <div className={`relative flex h-full flex-col ${compact ? "px-4 py-5" : "px-7 pt-5"}`}>
        <ol className="flex flex-wrap gap-2">
          {project.steps.map((step, index) => (
            <li
              key={step}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-white/80"
            >
              {index + 1}. {step}
            </li>
          ))}
        </ol>
        <div className={compact ? "pt-4" : "flex-1 pb-6 pt-6"}>
          <p className="text-sm font-medium" style={{ color: project.color }}>
            {project.kicker}
          </p>
          <p className={`mt-1 font-semibold tracking-tight text-white ${compact ? "text-xl" : "text-[1.65rem]"}`}>
            {project.title}
          </p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">{project.body}</p>
          {courses.length ? (
            <ul className="mt-4 space-y-1.5">
              {courses.map((course) => (
                <li key={course.href}>
                  <Link href={course.href} className="text-sm font-medium text-white underline-offset-2 hover:underline">
                    {course.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-5">
            <Link href={parcoursHref} className="inline-flex min-h-11 items-center text-sm font-semibold text-white">
              {project.moreLabel}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ParticuliersProjectTabs({
  coursesByProject,
  parcoursHref,
}: {
  coursesByProject: Record<string, Array<{ title: string; href: string }>>;
  parcoursHref: string;
}) {
  return (
    <HubVerticalTabs
      items={PARTICULIERS_PROJECTS}
      ariaLabel="Quel est votre projet ?"
      renderPanel={(project, compact) => (
        <ProjectPanel
          project={project}
          courses={coursesByProject[project.id] ?? []}
          parcoursHref={parcoursHref}
          compact={compact}
        />
      )}
    />
  );
}
