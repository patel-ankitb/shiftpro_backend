interface LogoProps {
  className?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  textColor?: string; 
}

export function Logo({ className = "", showTagline = false, size = "md" , textColor =""}: LogoProps) {
  const sizeClasses = {
    sm: "text-lg",
    md: "text-2xl", 
    lg: "text-4xl"
  };

  const taglineSizeClasses = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base"
  };

  return (
    <div className={`flex items-center ${className}`}>
      <div>
        <h1 className={`${sizeClasses[size]} font-bold ${textColor ? textColor : "text-foreground  dark:text-white"}`}>
          Shift<span className="text-blue-600">Pro</span>
        </h1>
        {showTagline && (
          <p className={`${taglineSizeClasses[size]} text-muted-foreground mt-1`}>
            Workforce Scheduling
          </p>
        )}
      </div>
    </div>
  );
}
