import Image from "next/image";

export function SponsorBoard() {
  return (
    <div className="sr-sponsor-board" aria-label="Programme partners and supporters">
      <div className="sr-sponsor-board__logos">
        <Image src="/sponsors/canada.png" alt="In partnership with Canada" width={331} height={143} priority unoptimized />
        <Image src="/sponsors/blue-sapphire-hub.png" alt="Blue Sapphire Hub" width={355} height={127} priority unoptimized />
        <Image src="/sponsors/rwl-nigeria.png" alt="Renewed Women's Voice and Leadership Nigeria Project" width={270} height={148} priority unoptimized />
        <Image src="/sponsors/actionaid.png" alt="ActionAid" width={415} height={80} priority unoptimized />
      </div>
    </div>
  );
}
