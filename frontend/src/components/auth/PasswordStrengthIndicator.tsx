import { evaluatePasswordStrength } from "@/lib/services/auth.service";
import { cn } from "@/lib/utils";

interface PasswordStrengthIndicatorProps {
  password: string;
}

export function PasswordStrengthIndicator({
  password,
}: PasswordStrengthIndicatorProps) {
  const { score, label } = evaluatePasswordStrength(password);

  const barColors: Record<number, string> = {
    0: "bg-[#E5E7EB]",
    1: "bg-[#DC2626]",
    2: "bg-[#CA8A04]",
    3: "bg-[#6B8F71]",
    4: "bg-[#16A34A]",
  };

  const textColors: Record<number, string> = {
    0: "text-[#6B7280]",
    1: "text-[#DC2626]",
    2: "text-[#CA8A04]",
    3: "text-[#4B6B50]",
    4: "text-[#16A34A]",
  };

  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={cn(
              "h-1.5 rounded-full transition-colors duration-200",
              score >= segment ? barColors[score] : "bg-[#E5E7EB]"
            )}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#6B7280]">Password strength</span>
        <span className={cn("font-medium", textColors[score])}>{label}</span>
      </div>
    </div>
  );
}

