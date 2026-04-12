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
  title: _title,
  showBack = false,
  backTo,
  rightSlot,
}: AppHeaderProps) {
  const navigate = useNavigate();

  return (
    <div className="fixed inset-x-0 top-0 z-40 md:px-6 md:pt-4">
      <div className="mx-auto w-full md:max-w-5xl lg:max-w-6xl">
        <div className="flex items-center justify-between border-b border-border/30 bg-background/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8 md:rounded-t-[32px]">
          <div className="flex flex-1 items-center">
            {showBack && (
              <button
                onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
                className="rounded-full p-1 transition-colors hover:bg-secondary/50"
              >
                <ArrowLeft className="w-5 h-5 text-foreground" />
              </button>
            )}
          </div>
          <div className="flex shrink-0 justify-center px-2">
            {title ? (
              <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                {title}
              </h1>
            ) : (
              <img
                src={flexedLogo}
                alt="Flexed"
                className="h-auto w-[42vw] max-w-[188px] min-w-[120px] sm:w-[26vw]"
              />
            )}
          <div className="flex flex-1 justify-center">
            <img
              src={flexedLogo}
              alt="Flexed"
              className="h-auto w-[42vw] max-w-[188px] min-w-[120px] sm:w-[26vw]"
            />
          </div>
          <div className="flex flex-1 justify-end">{rightSlot}</div>
        </div>
      </div>
    </div>
  );
}
