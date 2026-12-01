export function ObjectiveTile({ index, text }: { index: number; text: string }) {
  return (
    <article className="flex gap-4 rounded-[28px] bg-[#F4F3FA] p-5">
      <span className="text-[44px] font-extrabold leading-none tracking-[-1px] text-[#6E5BFF]">
        {index}
      </span>
      <p className="pt-1 text-[18px] font-bold leading-snug text-[#0E1230]">{text}</p>
    </article>
  );
}
