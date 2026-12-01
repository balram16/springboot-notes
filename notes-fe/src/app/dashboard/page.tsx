"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FolderKanban,
  Loader2,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { ApiClientError, projectsApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Project } from "@/types/api";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isHydrated, isAdmin, logout } = useAuth();

  const [projects, setProjects] = React.useState<Project[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<number | null>(null);

  const loadProjects = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectsApi.list();
      setProjects(data);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 401) {
          logout();
          router.replace("/login");
          return;
        }
        setError(err.message);
      } else {
        setError("Could not load projects. Make sure the backend server is running.");
      }
    } finally {
      setLoading(false);
    }
  }, [logout, router]);

  React.useEffect(() => {
    if (!isHydrated) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    loadProjects();
  }, [isHydrated, user, router, loadProjects]);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setCreating(true);
    try {
      const created = await projectsApi.create({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      setProjects((prev) => [created, ...prev]);
      setName("");
      setDescription("");
      setCreateOpen(false);
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : "Failed to create project."
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteProject(projectId: number) {
    setDeletingId(projectId);
    try {
      await projectsApi.remove(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to delete project."
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (!isHydrated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {isAdmin
                ? "Create projects, manage team members, and oversee tasks."
                : "Select a project you belong to and track your assigned tasks."}
            </p>
          </div>

          {isAdmin ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New Project
            </Button>
          ) : null}
        </div>

        {error ? (
          <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadProjects}>
              Retry
            </Button>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-10 flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
          </div>
        ) : projects.length === 0 ? (
          <Card className="mt-8 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-900">
                <FolderKanban className="h-6 w-6 text-zinc-500" />
              </div>
              <h2 className="mt-4 text-base font-semibold">No projects yet</h2>
              <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                {isAdmin
                  ? "Get started by creating your first team project."
                  : "You haven't been added to any project yet. Ask an Admin to add you."}
              </p>
              {isAdmin ? (
                <Button className="mt-5" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create Project
                </Button>
              ) : null}
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Card
                key={project.id}
                className="flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-1">{project.name}</CardTitle>
                    {isAdmin ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-zinc-400 hover:text-red-600"
                        disabled={deletingId === project.id}
                        onClick={() => handleDeleteProject(project.id)}
                        aria-label={`Delete ${project.name}`}
                      >
                        {deletingId === project.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    ) : null}
                  </div>
                  <CardDescription className="line-clamp-2 min-h-[2.5rem]">
                    {project.description || "No description provided."}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-900">
                  <Badge variant="secondary" className="gap-1">
                    <Users className="h-3 w-3" />
                    {project.members?.length ?? 0} members
                  </Badge>

                  <Link
                    href={`/projects/${project.id}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-zinc-900 hover:underline dark:text-zinc-100"
                  >
                    Open Tasks
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <Dialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Project"
        description="Add a new project workspace for your team."
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          {formError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
              {formError}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="project-name" className="text-sm font-medium">
              Project Name
            </label>
            <Input
              id="project-name"
              required
              placeholder="Website Redesign"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="project-desc" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="project-desc"
              placeholder="Short overview of project goals..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Create
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
