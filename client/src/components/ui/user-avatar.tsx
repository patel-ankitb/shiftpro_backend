import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User } from "lucide-react";

interface UserAvatarProps {
  user?: {
    firstName?: string;
    lastName?: string;
    username?: string;
    profilePicture?: string;
  };
  size?: "sm" | "md" | "lg";
  className?: string;
}

function getInitials(firstName?: string, lastName?: string, username?: string): string {
  if (firstName && lastName) {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  }
  if (username) {
    return username.slice(0, 2).toUpperCase();
  }
  return "U";
}

export function UserAvatar({ user, size = "md", className }: UserAvatarProps) {
  const sizeClasses = {
    sm: "h-6 w-6",
    md: "h-8 w-8",
    lg: "h-10 w-10"
  };

  const fallbackSizeClasses = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base"
  };

  const iconSizeClasses = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5"
  };

  // If className is provided, use it as override, otherwise use default size
  const finalClassName = className || sizeClasses[size];

  return (
    <Avatar className={finalClassName}>
      <AvatarImage src={user?.profilePicture} alt={user?.username || "User"} />
      <AvatarFallback className={fallbackSizeClasses[size]}>
        {user?.firstName || user?.lastName || user?.username ? (
          getInitials(user?.firstName, user?.lastName, user?.username)
        ) : (
          <User className={iconSizeClasses[size]} />
        )}
      </AvatarFallback>
    </Avatar>
  );
}