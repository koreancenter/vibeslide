import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg" | "full";
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  icon,
  className = "",
  children,
  ...props
}) => {
  const baseStyles = "flex items-center justify-center space-x-1.5 rounded-lg font-medium transition cursor-pointer disabled:opacity-40 whitespace-nowrap";

  const variants = {
    primary: "bg-blue-600 hover:bg-blue-500 text-white font-semibold",
    secondary: "bg-[#121620] hover:bg-white/[0.08] border border-white/[0.1] text-slate-200",
    danger: "bg-rose-900/60 hover:bg-rose-800/80 border border-rose-500/30 text-rose-200",
    ghost: "bg-transparent hover:bg-white/[0.08] text-slate-400 hover:text-white"
  };

  const sizes = {
    sm: "px-2 py-0.5 text-[11px]",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-sm",
    full: "w-full py-1.5 px-3 text-xs"
  };

  const combinedClassName = `${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`;

  return (
    <button className={combinedClassName.trim()} {...props}>
      {icon && <span>{icon}</span>}
      {children && <span>{children}</span>}
    </button>
  );
};
