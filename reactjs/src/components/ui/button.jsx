const sizes = {
  default: "h-10 px-4 py-2",
  sm: "h-9 px-3",
  lg: "h-11 px-8",
};

const variants = {
  default: "bg-white text-zinc-950 hover:bg-zinc-200",
  outline: "border border-white/30 bg-transparent text-foreground hover:bg-white/10",
};

export function Button({
  children,
  className = "",
  size = "default",
  variant = "default",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:pointer-events-none disabled:opacity-50 ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
