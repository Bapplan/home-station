/**
 * Projects list — table linked to each detail page.
 */
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { toRows } from "@/lib/toRows";

type Project = {
  id: string;
  slug: string;
  name: string;
  status: string;
  readiness_score: number;
};

export default function ProjectsRoute() {
  const { data, isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.get("/api/projects/"),
  });
  const rows = toRows<Project>(data);

  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-semibold">Projects</h1>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No projects yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Readiness</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(p => (
              <TableRow key={p.id}>
                <TableCell>
                  <Link to="/projects/$slug" params={{ slug: p.slug }}
                        className="underline">{p.name}</Link>
                </TableCell>
                <TableCell><Badge variant="secondary">{p.status}</Badge></TableCell>
                <TableCell>{p.readiness_score}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
