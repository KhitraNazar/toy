import { Button } from '@toy-shop/ui';

interface NotFoundContentProps {
  title: string;
  description: string;
  backHome: string;
  homeHref: string;
}

export function NotFoundContent({ title, description, backHome, homeHref }: NotFoundContentProps) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      <Button asChild>
        <a href={homeHref}>{backHome}</a>
      </Button>
    </main>
  );
}
