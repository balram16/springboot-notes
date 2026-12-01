"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { ApiClientError, projectsApi, tasksApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { PageResponse, Project, Task, TaskStatus } from "@/types/api";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const STATUS_OPTIONS: Array<TaskStatus | "ALL"> = [
  "ALL",
  "TODO",
  "IN_PROGRESS",
  "DONE",
];

function statusBadgeVariant(status: TaskStatus): "todo" | "progress" | "done" {
  if (status === "IN_PROGRESS") return "progress";
  if (status === "DONE") return "done";
  return "todo";
}

function ProjectDetailContent() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const { user, isHydrated, isAdmin, logout } = useAuth();
  const projectId = Number(params.projectId);

  const [project, setProject] = React.useState<Project | null>(null);
  const [tasksPage, setTasksPage] = React.useState<PageResponse<Task> | null>(null);
  const [statusFilter, setStatusFilter] = React.useState<TaskStatus | "ALL">("ALL");
  const [page, setPage] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [taskModalOpen, setTaskModalOpen] = React.useState(false);
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDescription, setTaskDescription] = React.useState("");
  const [assignedToId, setAssignedToId] = React.useState<string>("");
  const [creatingTask, setCreatingTask] = React.useState(false);
  const [taskFormError, setTaskFormError] = React.useState<string | null>(null);

  const [memberModalOpen, setMemberModalOpen] = React.useState(false);
  const [memberEmail, setMemberEmail] = React.useState("");
  const [addingMember, setAddingMember] = React.useState(false);
  const [memberError, setMemberError] = React.useState<string | null>(null);

  const [updatingTaskId, setUpdatingTaskId] = React.useState<number | null>(null);
  const [deletingTaskId, setDeletingTaskId] = React.useState<number | null>(null);

  const loadData = React.useCallback(async () => {
    if (!Number.isFinite(projectId)) return;
    setLoading(true);
    setError(null);
    try {
      const [allProjects, tasksRes] = await Promise.all([
        projectsApi.list(),
        tasksApi.list(projectId, { status: statusFilter, page, size: 6 }),
      ]);
      const matched = allProjects.find((p) => p.id === projectId) ?? null;
      setProject(matched);
      setTasksPage(tasksRes);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 401) {
          logout();
          router.replace("/login");
          return;
        }
        setError(err.message);
      } else {
        setError("Failed to load project tasks. Make sure the backend is running.");
      }
    } finally {
      setLoading(false);
    }
  }, [projectId, statusFilter, page, logout, router]);

  React.useEffect(() => {
    if (!isHydrated) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    loadData();
  }, [isHydrated, user, router, loadData]);

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    setTaskFormError(null);
    setCreatingTask(true);
    try {
      await tasksApi.create(projectId, {
        title: taskTitle.trim(),
        description: taskDescription.trim() || undefined,
        assignedToId: assignedToId ? Number(assignedToId) : null,
      });
      setTaskTitle("");
      setTaskDescription("");
      setAssignedToId("");
      setTaskModalOpen(false);
      await loadData();
    } catch (err) {
      setTaskFormError(
        err instanceof ApiClientError ? err.message : "Failed to create task."
      );
    } finally {
      setCreatingTask(false);
    }
  }

  async function handleStatusChange(taskId: number, status: TaskStatus) {
    setUpdatingTaskId(taskId);
    try {
      const updated = await tasksApi.updateStatus(projectId, taskId, { status });
      setTasksPage((prev) =>
        prev
          ? {
              ...prev,
              content: prev.content.map((t) => (t.id === taskId ? updated : t)),
            }
          : prev
      );
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to update task status."
      );
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function handleDeleteTask(taskId: number) {
    setDeletingTaskId(taskId);
    try {
      await tasksApi.remove(projectId, taskId);
      await loadData();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to delete task."
      );
    } finally {
      setDeletingTaskId(null);
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setMemberError(null);
    setAddingMember(true);
    try {
      const updatedProject = await projectsApi.addMember(projectId, {
        email: memberEmail.trim(),
      });
      setProject(updatedProject);
      setMemberEmail("");
      setMemberModalOpen(false);
    } catch (err) {
      setMemberError(
        err instanceof ApiClientError ? err.message : "Failed to add member."
      );
    } finally {
      setAddingMember(false);
    }
  }

  if (!isHydrated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  const tasks = tasksPage?.content ?? [];
  const members = project?.members ?? [];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {project ? project.name : `Project #${projectId}`}
            </h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {project?.description || "Manage project tasks and track progress."}
            </p>
            {members.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500">
                  <Users className="h-3.5 w-3.5" />
                  Members:
                </span>
                {members.map((m) => (
                  <Badge key={m.id} variant="secondary">
                    {m.name}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <Button variant="outline" onClick={() => setMemberModalOpen(true)}>
                <UserPlus className="h-4 w-4" />
                Add Member
              </Button>
            ) : null}
            <Button onClick={() => setTaskModalOpen(true)}>
              <Plus className="h-4 w-4" />
              New Task
            </Button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          {STATUS_OPTIONS.map((status) => {
            const active = statusFilter === status;
            return (
              <Button
                key={status}
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => {
                  setStatusFilter(status);
                  setPage(0);
                }}
              >
                {status.replace("_", " ")}
              </Button>
            );
          })}
        </div>

        {error ? (
          <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadData}>
              Retry
            </Button>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-10 flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
          </div>
        ) : tasks.length === 0 ? (
          <Card className="mt-6 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <h2 className="text-base font-semibold">No tasks found</h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {statusFilter === "ALL"
                  ? "Create the first task in this project."
                  : `No tasks with status ${statusFilter.replace("_", " ")}.`}
              </p>
              <Button className="mt-4" onClick={() => setTaskModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Create Task
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="mt-6 space-y-3">
              {tasks.map((task) => (
                <Card key={task.id}>
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-zinc-900 dark:text-zinc-50">
                          {task.title}
                        </h3>
                        <Badge variant={statusBadgeVariant(task.status)}>
                          {task.status.replace("_", " ")}
                        </Badge>
                      </div>
                      {task.description ? (
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                          {task.description}
                        </p>
                      ) : null}
                      <p className="text-xs text-zinc-400">
                        Assigned to:{" "}
                        <span className="font-medium text-zinc-600 dark:text-zinc-300">
                          {task.assignedTo ? task.assignedTo.name : "Unassigned"}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Update status for ${task.title}`}
                        value={task.status}
                        disabled={updatingTaskId === task.id}
                        onChange={(e) =>
                          handleStatusChange(task.id, e.target.value as TaskStatus)
                        }
                        className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-900 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                      >
                        <option value="TODO">TODO</option>
                        <option value="IN_PROGRESS">IN PROGRESS</option>
                        <option value="DONE">DONE</option>
                      </select>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-zinc-400 hover:text-red-600"
                        disabled={deletingTaskId === task.id}
                        onClick={() => handleDeleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                      >
                        {deletingTaskId === task.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {tasksPage && tasksPage.totalPages > 1 ? (
              <div className="mt-6 flex items-center justify-between">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Page {tasksPage.number + 1} of {tasksPage.totalPages} (
                  {tasksPage.totalElements} tasks)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={tasksPage.first}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={tasksPage.last}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </main>

      {/* Create Task Dialog */}
      <Dialog
        open={taskModalOpen}
        onOpenChange={setTaskModalOpen}
        title="Create Task"
        description="Add a new task and optionally assign it to a project member."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          {taskFormError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
              {taskFormError}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="task-title" className="text-sm font-medium">
              Title
            </label>
            <Input
              id="task-title"
              required
              placeholder="Implement JWT filter"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-desc" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="task-desc"
              placeholder="Acceptance criteria or notes..."
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-assignee" className="text-sm font-medium">
              Assign To
            </label>
            <select
              id="task-assignee"
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="flex h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 py-1 text-sm text-zinc-900 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creatingTask}>
              {creatingTask ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Create Task
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add Member Dialog */}
      <Dialog
        open={memberModalOpen}
        onOpenChange={setMemberModalOpen}
        title="Add Team Member"
        description="Invite a registered user to this project by email."
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          {memberError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
              {memberError}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="member-email" className="text-sm font-medium">
              User Email
            </label>
            <Input
              id="member-email"
              type="email"
              required
              placeholder="teammate@company.com"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setMemberModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={addingMember}>
              {addingMember ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Add Member
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

export default function ProjectDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
        </div>
      }
    >
      <ProjectDetailContent />
    </React.Suspense>
  );
}
