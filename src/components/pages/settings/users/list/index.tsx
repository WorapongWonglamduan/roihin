"use client";

import { useTranslations } from "next-intl";
import { MoreHorizontal, PackageOpen, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { UserFormDialog } from "../other/user-form-dialog";
import { useUsersListPage } from "./helper";

export function UsersList() {
  const t = useTranslations("admin.settings.users");
  const tCommon = useTranslations("common");
  const { table, pagination, actions, dialog, formDialog } = useUsersListPage();

  return (
    <div className="flex flex-col gap-4 p-8">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Users className="size-4.5 text-primary" />
            </div>
            <div>
              <CardTitle>{t("title")}</CardTitle>
              <CardDescription>{t("itemCount", { count: pagination.total })}</CardDescription>
            </div>
          </div>
          <CardAction>
            <Button onClick={actions.openCreate}>
              <Plus />
              {t("addButton")}
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("columns.name")}</TableHead>
                  <TableHead>{t("columns.email")}</TableHead>
                  <TableHead>{t("columns.roles")}</TableHead>
                  <TableHead>{t("columns.status")}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.isLoading &&
                  Array.from({ length: 3 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 5 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full max-w-32" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!table.isLoading &&
                  table.items.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{user.email}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {user.roles.map((r) => (
                            <Badge key={r.role.id} variant="outline">
                              {r.role.name}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.isActive ? "default" : "outline"}>
                          {user.isActive ? t("active") : t("inactive")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
                              <MoreHorizontal />
                              <span className="sr-only">{tCommon("actions")}</span>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => actions.openEdit(user)}>
                                <Pencil />
                                {t("edit")}
                              </DropdownMenuItem>
                              <DropdownMenuItem variant="destructive" onClick={() => actions.requestDelete(user)}>
                                <Trash2 />
                                {t("delete")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {!table.isLoading && table.items.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
                <PackageOpen className="size-8 text-muted-foreground/50" />
                {t("empty")}
              </div>
            )}
          </div>

          {table.error && <p className="text-sm text-destructive">{table.error}</p>}

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{t("itemCount", { count: pagination.total })}</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => pagination.setPage(pagination.page - 1)}
              >
                {tCommon("pagination.previous")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page * pagination.limit >= pagination.total}
                onClick={() => pagination.setPage(pagination.page + 1)}
              >
                {tCommon("pagination.next")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <EntityDialog
        open={dialog.open}
        onOpenChange={(open) => {
          if (!open) dialog.onClose();
        }}
        title={t("confirmDeleteTitle")}
        description={dialog.deleteError ?? (dialog.pendingDelete ? t("confirmDeleteDescription", { name: dialog.pendingDelete.name }) : undefined)}
        footer={
          <>
            <Button variant="outline" onClick={dialog.onClose}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" onClick={dialog.onConfirm}>
              {t("delete")}
            </Button>
          </>
        }
      />

      <UserFormDialog
        key={formDialog.editing?.id ?? "create"}
        open={formDialog.open}
        onOpenChange={(open) => {
          if (!open) formDialog.onClose();
        }}
        editing={formDialog.editing}
        onSaved={formDialog.onSaved}
      />
    </div>
  );
}
