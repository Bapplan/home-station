/**
 * AboutSection — version + commit + spec / docs links.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { useAbout } from "@/lib/api/settings";

export function AboutSection() {
  const { data, isLoading } = useAbout();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">About</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isLoading || !data ? (
          <Skeleton className="h-16" />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{data.title}</span>
              <StatusBadge tone="info">v{data.version}</StatusBadge>
              {data.commit ? (
                <code className="text-xs text-muted-foreground">
                  {data.commit}
                </code>
              ) : null}
              {data.debug ? <StatusBadge tone="warn">debug</StatusBadge> : null}
            </div>
            <ul className="space-y-1 text-xs">
              {Object.entries(data.links).map(([key, href]) => (
                <li key={key}>
                  <span className="text-muted-foreground">{key}: </span>
                  <a
                    href={href}
                    className="text-sky-400 hover:underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {href}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
