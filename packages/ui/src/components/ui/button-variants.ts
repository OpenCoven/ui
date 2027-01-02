import { cva } from "class-variance-authority";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control,var(--radius-2))] border border-transparent text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/18%),0_1px_2px_rgb(0_0_0/20%)] hover:bg-[var(--oc-action-hover)] active:translate-y-px",
        presence:
          "bg-presence text-presence-foreground shadow-[inset_0_1px_0_rgb(255_255_255/18%),0_1px_2px_rgb(0_0_0/20%)] hover:bg-presence/85 active:translate-y-px",
        outline:
          "border-border bg-card text-card-foreground shadow-[var(--elevation-1,0_0_transparent)] hover:bg-muted aria-expanded:bg-muted",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-accent aria-expanded:bg-accent",
        ghost: "text-foreground hover:bg-muted aria-expanded:bg-muted",
        destructive:
          "border-destructive/35 bg-destructive/12 text-destructive hover:bg-destructive/20",
        "destructive-ghost": "text-destructive hover:bg-destructive/12",
        link: "text-[color:color-mix(in_oklch,var(--presence,var(--foreground))_60%,var(--foreground))] underline-offset-4 hover:underline",
      },
      density: {
        default: "h-8 px-3",
        compact: "h-7 px-2 text-xs",
      },
      size: {
        default: "",
        icon: "aspect-square px-0",
      },
    },
    defaultVariants: {
      variant: "outline",
      density: "default",
      size: "default",
    },
  },
);

export { buttonVariants };
