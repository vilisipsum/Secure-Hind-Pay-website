import { contact, subsidy, pages, pagePaths, portal } from "@/config/site";
import { defaultAssumptions, assumptionsSchema, estimateDisclaimer } from "@/config/calculator";
import { type Database } from "@/lib/admin/access";
import { SaveForm } from "./controls";
import { saveSeo, saveSetting } from "./settings-actions";

function Verification() {
  return (
    <label className="ad-check">
      <input type="checkbox" required name="verified" />I checked these details for public use.
    </label>
  );
}

export async function Settings({ db, tab, path }: { db: Database; tab: string; path: string }) {
  if (tab === "pages") return <PageSettings db={db} path={pagePaths.includes(path) ? path : "/"} />;
  const { data, error } = await db
    .from("site_settings")
    .select("key,value,updated_at")
    .in("key", tab === "calculator" ? ["calculator"] : ["contact", "subsidy"]);
  if (error) throw new Error("Could not read site settings.");
  const settings = Object.fromEntries(data.map((row) => [row.key, row]));
  function identity(name: string) {
    return (
      <>
        <input type="hidden" name="key" value={name} />
        <input type="hidden" name="version" value={settings[name]?.updated_at || ""} />
      </>
    );
  }
  if (tab === "calculator") {
    const calc = assumptionsSchema.safeParse(settings.calculator?.value).data ?? defaultAssumptions;
    return (
      <section className="ad-box">
        <h2>Calculator assumptions</h2>
        <p>{estimateDisclaimer} Leave both prices blank until a range has been approved.</p>
        <SaveForm action={saveSetting}>
          {identity("calculator")}
          <div className="ad-pair">
            <label>
              Monthly generation per kW (kWh)
              <input
                type="number"
                required
                min="1"
                max="500"
                step="any"
                name="generationPerKw"
                defaultValue={calc.generationPerKw}
              />
            </label>
            <label>
              Roof area per kW (sq ft)
              <input
                type="number"
                required
                min="1"
                max="1000"
                step="any"
                name="areaPerKw"
                defaultValue={calc.areaPerKw}
              />
            </label>
            <label>
              Low price per kW (₹)
              <input
                type="number"
                min="0.01"
                max="10000000"
                step="0.01"
                name="costMinPerKw"
                defaultValue={calc.costMinPerKw ?? ""}
              />
            </label>
            <label>
              High price per kW (₹)
              <input
                type="number"
                min="0.01"
                max="10000000"
                step="0.01"
                name="costMaxPerKw"
                defaultValue={calc.costMaxPerKw ?? ""}
              />
            </label>
          </div>
          <Verification />
        </SaveForm>
      </section>
    );
  }
  const info = { ...contact, ...settings.contact?.value };
  return (
    <>
      <section className="ad-box">
        <h2>Public business details</h2>
        <p>Use ten-digit Indian numbers without the country code. Leave unverified fields empty.</p>
        <SaveForm action={saveSetting}>
          {identity("contact")}
          <div className="ad-pair">
            <label>
              Phone
              <input
                name="phone"
                type="tel"
                inputMode="tel"
                maxLength={10}
                pattern="[0-9]{10}"
                defaultValue={info.phone}
              />
            </label>
            <label>
              WhatsApp
              <input
                name="whatsapp"
                type="tel"
                inputMode="tel"
                maxLength={10}
                pattern="[0-9]{10}"
                defaultValue={info.whatsapp}
              />
            </label>
            <label>
              Enquiry email
              <input name="email" type="email" maxLength={254} defaultValue={info.email} />
            </label>
            <label>
              Privacy email
              <input name="privacyEmail" type="email" maxLength={254} defaultValue={info.privacyEmail} />
            </label>
            <label>
              GST or registration number
              <input name="gst" maxLength={80} defaultValue={info.gst} />
            </label>
            <label>
              Google review link
              <input name="reviewUrl" type="url" defaultValue={info.reviewUrl} />
            </label>
          </div>
          <label>
            Full public address
            <textarea name="address" maxLength={500} rows={3} defaultValue={info.address} />
          </label>
          <label>
            Approved data retention policy
            <textarea name="retention" maxLength={500} rows={3} defaultValue={info.retention} />
          </label>
          <Verification />
        </SaveForm>
      </section>
      <section className="ad-box">
        <h2>Subsidy guidance</h2>
        <p>
          Check the{" "}
          <a href={portal} rel="noreferrer" target="_blank">
            official PM Surya Ghar portal
          </a>{" "}
          and verify current eligibility before saving. The site appends the source and reminder.
        </p>
        <SaveForm action={saveSetting}>
          {identity("subsidy")}
          <label>
            Public guidance
            <textarea
              name="text"
              rows={4}
              required
              maxLength={1500}
              defaultValue={settings.subsidy?.value?.text ?? subsidy.text}
            />
          </label>
          <Verification />
        </SaveForm>
      </section>
    </>
  );
}

async function PageSettings({ db, path }: { db: Database; path: string }) {
  const [meta, blocks] = await Promise.all([
    db.from("seo_meta").select("title,description,updated_at").eq("path", path).maybeSingle(),
    db.from("site_settings").select("value,updated_at").eq("key", "blocks").maybeSingle(),
  ]);
  if (blocks.error || meta.error) throw new Error("Could not load page settings.");
  const block = blocks.data?.value?.[path];
  return (
    <div key={path} className="ad-fields">
      <form method="get" action="/admin" className="ad-actions">
        <input type="hidden" name="tab" value="pages" />
        <label className="ad-grow">
          Page
          <select name="path" defaultValue={path}>
            {pagePaths.map((url) => (
              <option key={url} value={url}>
                {url}
              </option>
            ))}
          </select>
        </label>
        <button className="ad-button">Open</button>
        <a href={path} target="_blank" rel="noreferrer" className="ad-button ad-outline">
          View page
        </a>
      </form>
      <section className="ad-box">
        <h2>Additional page section</h2>
        <p>Clear both fields to remove this section. Article content is managed in the blog.</p>
        <SaveForm action={saveSetting}>
          <input type="hidden" name="key" value="blocks" />
          <input type="hidden" name="path" value={path} />
          <input type="hidden" name="version" value={blocks.data?.updated_at ?? ""} />
          <label>
            Heading
            <input name="title" defaultValue={block?.title ?? ""} maxLength={160} />
          </label>
          <label>
            Text
            <textarea name="body" defaultValue={block?.body ?? ""} rows={6} maxLength={5000} />
          </label>
          <Verification />
        </SaveForm>
      </section>
      <section className="ad-box">
        <h2>Search appearance</h2>
        <SaveForm action={saveSeo}>
          <input type="hidden" name="path" value={path} />
          <input type="hidden" name="version" value={meta.data?.updated_at ?? ""} />
          <label>
            SEO title
            <input name="title" required defaultValue={meta.data?.title || pages[path][0]} maxLength={150} />
          </label>
          <label>
            Meta description
            <textarea
              name="description"
              required
              defaultValue={meta.data?.description || pages[path][1]}
              rows={3}
              maxLength={350}
            />
          </label>
          <Verification />
        </SaveForm>
      </section>
    </div>
  );
}
