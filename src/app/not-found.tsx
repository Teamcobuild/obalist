import { MapTrifold } from "@phosphor-icons/react/ssr";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Surface";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <EmptyState
        icon={<MapTrifold size={28} weight="duotone" />}
        title="Page not found"
        description="The page you're looking for doesn't exist or has moved."
        action={<ButtonLink href="/">Back to home</ButtonLink>}
      />
    </main>
  );
}
