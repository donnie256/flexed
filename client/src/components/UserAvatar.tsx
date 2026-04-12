import { useState } from "react";

interface UserAvatarProps {
  initials: string;
  name: string;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
}

const sizeMap = {
  sm: "w-10 h-10 text-sm",
  md: "w-12 h-12 text-base",
  lg: "w-16 h-16 text-xl",
};

export function UserAvatar({
  initials,
  name,
  size = "md",
  onClick,
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const avatarUrl = `https://i.pravatar.cc/150?u=${encodeURIComponent(name)}`;

  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1"
      disabled={!onClick}
    >
      <div
        className={`${sizeMap[size]} rounded-full overflow-hidden bg-primary flex items-center justify-center text-primary-foreground font-bold`}
      >
        {imgError ? (
          initials
        ) : (
          <img
            src={avatarUrl}
            alt={name}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        )}
      </div>
      <span className="text-xs text-foreground font-medium max-w-[60px] truncate">
        {name}
      </span>
    </button>
  );
}
