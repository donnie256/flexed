import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import flexedLogo from "../../assets/flexed-logo.png";

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  backTo?: string;
  rightSlot?: React.ReactNode;
}

export function AppHeader({
  title,
  showBack = false,
  backTo,
  rightSlot,
}: AppHeaderProps) {
  const navigate = useNavigate();

  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div className="w-10">
        {showBack && (
          <button
            onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
            className="p-1 rounded-full hover:bg-secondary/50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
        )}
      </div>
      <div className="flex-1 flex justify-center">
        {title ? (
          <h1 className="text-xl font-bold text-foreground tracking-tight">
            {title}
          </h1>
        ) : (
          <img src={flexedLogo} alt="Flexed" className="w-[50vw] max-w-[188px] h-auto" />
        )}
      </div>
      <div className="w-10 flex justify-end">{rightSlot}</div>
    </div>
  );
}
