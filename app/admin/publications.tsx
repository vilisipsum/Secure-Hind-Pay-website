import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { z } from "zod";
import { type Database } from "@/lib/admin/access";
import { sanitizeArticle } from "@/lib/admin/article";
import { adminURL, formatTime, pageNumber, param, type Params, type Publication } from "@/lib/admin/model";
import { SaveForm } from "./controls";
import { Pager } from "./list-tools";
import ArticleEditor from "./editor";
import { savePublication, removeDraft } from "./publication-actions";

type Item = Partial<{
  id: string;
  title: string;
  slug: string;
  author: string;
  content: string;
  excerpt: string;
  image_url: string;
  alt: string;
  category: string;
  description: string;
  location: string;
  seo_title: string;
  seo_description: string;
  published_at: string;
  updated_at: string;
  capacity_kw: number;
  quote: string;
  name: string;
  published: boolean;
}>;
const labels = { posts: "article", projects: "project", testimonials: "testimonial" };

function Identity({ table, item }: { table: Publication; item: Item }) {
  return (
    <>
      <input name="table" type="hidden" value={table} />
      <input name="id" type="hidden" value={item.id || ""} />
      <input name="version" type="hidden" value={item.updated_at || ""} />
    </>
  );
}

function PublicationForm({ table, item }: { table: Publication; item: Item }) {
  const isPost = table === "posts";
  return (
    <>
      <Link href={adminURL(table)}>← Back to list</Link>
      <section className="ad-box">
        <h2>
          {item.id ? "Edit" : "Create"} {labels[table]}
        </h2>
        <SaveForm action={savePublication} label={"Save " + labels[table]}>
          <Identity table={table} item={item} />
          {table === "testimonials" ? (
            <>
              <label>
                Approved customer name
                <input name="name" defaultValue={item.name} required maxLength={120} />
              </label>
              <label>
                Verbatim feedback
                <textarea name="quote" rows={6} defaultValue={item.quote} required maxLength={1800} />
              </label>
              <label>
                Location, if approved
                <input name="location" defaultValue={item.location ?? ""} maxLength={150} />
              </label>
            </>
          ) : (
            <>
              <label>
                Title
                <input name="title" required defaultValue={item.title} maxLength={160} />
              </label>
              {isPost ? (
                <>
                  <div className="ad-pair">
                    <label>
                      Article slug
                      <input
                        name="slug"
                        required
                        defaultValue={item.slug}
                        maxLength={160}
                        pattern="[a-z0-9]+(-[a-z0-9]+)*"
                        title="Use lowercase letters, numbers and hyphens"
                      />
                    </label>
                    <label>
                      Author
                      <input name="author" defaultValue={item.author} maxLength={120} />
                    </label>
                  </div>
                  <label>
                    Summary
                    <textarea name="excerpt" defaultValue={item.excerpt} maxLength={600} rows={3} />
                  </label>
                  <ArticleEditor initial={sanitizeArticle(item.content ?? "")} />
                  <label>
                    SEO title
                    <input name="seo_title" maxLength={150} defaultValue={item.seo_title} />
                  </label>
                  <label>
                    Meta description
                    <textarea
                      name="seo_description"
                      maxLength={320}
                      rows={3}
                      defaultValue={item.seo_description}
                    />
                  </label>
                  {item.published_at && (
                    <p className="ad-hint">First published {formatTime(item.published_at)} IST</p>
                  )}
                </>
              ) : (
                <>
                  <label>
                    Category
                    <input name="category" required defaultValue={item.category} maxLength={80} />
                  </label>
                  <label>
                    Description
                    <textarea name="description" defaultValue={item.description} maxLength={1500} rows={4} />
                  </label>
                  <p className="ad-hint">Leave unverified location and capacity blank.</p>
                  <div className="ad-pair">
                    <label>
                      Location
                      <input name="location" defaultValue={item.location ?? ""} maxLength={150} />
                    </label>
                    <label>
                      Capacity in kW
                      <input
                        name="capacity_kw"
                        defaultValue={item.capacity_kw ?? ""}
                        type="number"
                        step="any"
                        min="0.001"
                        max="10000000"
                      />
                    </label>
                  </div>
                </>
              )}
              <h3>{isPost ? "Featured image" : "Project photograph"}</h3>
              {item.image_url && (
                <Image
                  width={420}
                  height={245}
                  src={item.image_url}
                  alt={item.alt || "Current image"}
                  className="ad-preview"
                />
              )}
              <p className="ad-hint">
                All uploads are public, including draft images. Use only approved files. JPEG, PNG, AVIF or
                WebP up to 4 MiB.
              </p>
              <label>
                {item.image_url ? "Replace image" : "Upload image"}
                <input type="file" name="image" accept="image/jpeg,image/png,image/avif,image/webp" />
              </label>
              <label>
                Image description for screen readers
                <input name="alt" maxLength={300} defaultValue={item.alt} />
              </label>
            </>
          )}
          <label className="ad-check">
            <input name="verified" type="checkbox" />I verified the facts, permissions and rights to publish
            this content.
          </label>
          <label className="ad-check">
            <input name="published" type="checkbox" defaultChecked={item.published} />
            Publish on the website
          </label>
          <p className="ad-hint">
            Clear “Publish on the website” to save as a draft or take a live entry offline.
          </p>
        </SaveForm>
      </section>
      {item.id && !item.published && (
        <details className="ad-box">
          <summary>Delete draft</summary>
          <SaveForm action={removeDraft} label="Delete draft" danger>
            <Identity table={table} item={item} />
            <label className="ad-check">
              <input type="checkbox" name="confirmation" required />
              Permanently remove this entry. Uploaded images remain in the media bucket.
            </label>
          </SaveForm>
        </details>
      )}
    </>
  );
}

export async function Publications({
  db,
  table,
  params,
}: {
  db: Database;
  table: Publication;
  params: Params;
}) {
  const id = param(params, "id");
  if (id === "new") return <PublicationForm key="new" table={table} item={{}} />;
  if (z.uuid().safeParse(id).success) {
    const { data, error } = await db.from(table).select("*").eq("id", id).maybeSingle();
    if (error) throw new Error("Could not load the selected item.");
    if (data) return <PublicationForm key={id} table={table} item={data} />;
  }
  const page = pageNumber(params);
  const size = 20;
  const { data, count, error } = await db
    .from(table)
    .select(table === "testimonials" ? "id,name,published,updated_at" : "id,title,published,updated_at", {
      count: "exact",
    })
    .order("updated_at", { ascending: false })
    .order("id")
    .range((page - 1) * size, page * size - 1)
    .returns<(Item & { id: string; updated_at: string })[]>();
  if (error) throw new Error("Could not load the collection.");
  const saved = param(params, "saved");
  return (
    <section className="ad-box">
      <div className="ad-actions">
        <Link className="ad-button" href={adminURL(table, { id: "new" })}>
          <Plus size={17} />
          New {labels[table]}
        </Link>
        <span role="status" className="ad-success">
          {saved === "published"
            ? "Published."
            : saved === "draft"
              ? "Draft saved."
              : saved === "removed"
                ? "Draft deleted."
                : null}
        </span>
      </div>
      {!data.length && <p>No entries here yet.</p>}
      {data.map((row) => (
        <div className="ad-list-item" key={row.id}>
          <div>
            <Link href={adminURL(table, { id: row.id })}>{row.title || row.name}</Link>
            <small>Updated {formatTime(row.updated_at)} IST</small>
          </div>
          <span className="ad-tag" data-status={row.published ? "Converted" : ""}>
            {row.published ? "Published" : "Draft"}
          </span>
        </div>
      ))}
      <Pager tab={table} count={count || 0} page={page} size={size} />
    </section>
  );
}
