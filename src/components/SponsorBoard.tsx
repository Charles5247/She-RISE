import Image from "next/image";

export function SponsorBoard() {
  return (
    <div className="sr-sponsor-board" aria-label="Programme partners and supporters">
      <Image
        src="/sponsor-board.png"
        alt="In partnership with Canada, Blue Sapphire Hub, Renewed Women's Voice and Leadership Nigeria Project, and ActionAid"
        width={2876}
        height={382}
        priority
        unoptimized
      />
    </div>
  );
}
