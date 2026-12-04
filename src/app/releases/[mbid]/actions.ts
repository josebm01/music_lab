"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { addToCollection, removeFromCollection } from "@/lib/collection";
import { isMbid } from "@/lib/releases";

export async function addToCollectionAction(releaseId: string): Promise<void> {
  await requireUser();
  if (!isMbid(releaseId)) return;
  await addToCollection(releaseId);
  refresh();
}

export async function removeFromCollectionAction(releaseId: string): Promise<void> {
  await requireUser();
  if (!isMbid(releaseId)) return;
  await removeFromCollection(releaseId);
  refresh();
}
