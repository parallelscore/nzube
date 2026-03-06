import nzubeIcon from "@/assets/nzube-icon.png";

interface NzubeLogoProps {
  size?: number;
  className?: string;
}

export function NzubeLogo({ size = 32, className }: NzubeLogoProps) {
  return (
    <div
      className={className}
      style={{ width: size, height: size }}
    >
      <img
        src={nzubeIcon}
        alt="Nzube"
        width={size}
        height={size}
        className="object-contain"
      />
    </div>
  );
}
