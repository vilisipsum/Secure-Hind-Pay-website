"use client";

import { useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

export default function ArticleEditor({ initial }: { initial: string }) {
  const [url, setUrl] = useState("");
  const [editingLink, setEditingLink] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, defaultProtocol: "https", autolink: false },
      }),
    ],
    content: initial,
    editorProps: { attributes: { role: "textbox", "aria-label": "Article body", "aria-multiline": "true" } },
  });
  if (!editor)
    return (
      <label>
        Article body
        <textarea name="content" defaultValue={initial} readOnly rows={6} />
      </label>
    );
  const toolbar = [
    {
      name: "Heading",
      active: editor.isActive("heading", { level: 2 }),
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      name: "Subheading",
      active: editor.isActive("heading", { level: 3 }),
      run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    { name: "Bold", active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    {
      name: "Italic",
      active: editor.isActive("italic"),
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      name: "Bullets",
      active: editor.isActive("bulletList"),
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      name: "Numbers",
      active: editor.isActive("orderedList"),
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      name: "Quote",
      active: editor.isActive("blockquote"),
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      name: "Link",
      active: editor.isActive("link"),
      run: () => {
        setUrl(editor.getAttributes("link").href ?? "");
        setEditingLink(!editingLink);
      },
    },
  ];
  const valid = /^(https?:\/\/|\/(?!\/)|mailto:|tel:)[^\s\\]+$/i.test(url) || url === "/";
  function applyLink() {
    if (!editor || !valid) return;
    const chain = editor.chain().focus().extendMarkRange("link");
    if (editor.state.selection.empty && !editor.isActive("link")) {
      chain.insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
    } else chain.setLink({ href: url }).run();
    setEditingLink(false);
  }
  return (
    <div className="ad-editor">
      <strong>Article body</strong>
      <input type="hidden" name="content" value={editor.getHTML()} />
      <div role="group" aria-label="Article formatting">
        {toolbar.map((tool) => (
          <button key={tool.name} type="button" aria-pressed={tool.active} onClick={tool.run}>
            {tool.name}
          </button>
        ))}
      </div>
      {editingLink && (
        <div className="ad-actions">
          <label className="ad-grow">
            URL or path
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyLink();
                }
              }}
              placeholder="/contact"
            />
          </label>
          <button type="button" className="ad-button" disabled={!valid} onClick={applyLink}>
            Apply link
          </button>
          <button
            type="button"
            className="ad-button ad-outline"
            onClick={() => {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              setEditingLink(false);
            }}
          >
            Remove link
          </button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
