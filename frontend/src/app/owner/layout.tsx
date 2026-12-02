import { OwnerShell } from "@/components/layout/OwnerShell";

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  return <OwnerShell>{children}</OwnerShell>;
}