import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AdminError, requireEditor, type Database } from "./access";
import { type Feedback } from "./model";

export function checkWrite(result: { error: { code: string } | null; data: unknown }) {
  if (result.error?.code === "23505")
    throw new AdminError("That entry already exists. Check the slug or reload the page.");
  if (result.error) throw new AdminError("Could not save these details. Check all fields and your access.");
  if (!result.data)
    throw new AdminError("This record has changed. Copy your edits and reload before trying again.");
}

export function friendlyError(error: unknown) {
  if (error instanceof AdminError) return error.message;
  if (error instanceof z.ZodError) {
    const { path, message } = error.issues[0];
    return [path.join(" ").replaceAll("_", " "), message].filter(Boolean).join(" · ");
  }
  return "The server could not complete this action. Please try again.";
}

export async function save(
  mutation: (db: Database) => Promise<void | string>,
  publish = false,
): Promise<Feedback> {
  try {
    const destination = await mutation(await requireEditor());
    if (publish) revalidatePath("/", "layout");
    else revalidatePath("/admin");
    return destination ? { destination } : { message: "Changes saved." };
  } catch (error) {
    return { error: friendlyError(error) };
  }
}
