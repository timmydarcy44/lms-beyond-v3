import type { AgendaMember } from "@/lib/control/agenda/types";

export function MemberAvatars({
  ids,
  members,
  size = 22,
}: {
  ids: string[];
  members: AgendaMember[];
  size?: number;
}) {
  const shown = ids.map((id) => members.find((member) => member.id === id)).filter(Boolean) as AgendaMember[];
  if (!shown.length) return null;
  return (
    <div className="flex items-center">
      {shown.map((member, index) => (
        <span
          key={member.id}
          title={member.fullName}
          className="grid place-items-center rounded-full border border-[#0A0F1E] text-[10px] font-bold text-[#070C1C]"
          style={{
            width: size,
            height: size,
            marginLeft: index ? -6 : 0,
            background: member.color,
            zIndex: shown.length - index,
          }}
        >
          {member.initials}
        </span>
      ))}
    </div>
  );
}
