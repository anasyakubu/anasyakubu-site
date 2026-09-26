import { useEffect, useState, type ReactNode } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, Strikethrough, List, ListOrdered, Heading2, Heading3, Link as LinkIcon, Quote, Undo, Redo, Code, SquareCode, ImagePlus, Minus, Pilcrow } from "lucide-react";
import { MediaLibraryGrid } from "./MediaPicker";
import { Modal } from "./Modal";

export const CODE_LANGUAGES: [string, string][] = [
  ["ts", "TypeScript"], ["tsx", "TSX"], ["js", "JavaScript"], ["jsx", "JSX"], ["python", "Python"], ["bash", "Terminal / Bash"], ["json", "JSON"], ["yaml", "YAML"],
  ["sql", "SQL"], ["html", "HTML"], ["css", "CSS"], ["php", "PHP"], ["go", "Go"], ["dockerfile", "Dockerfile"], ["diff", "Diff"], ["plaintext", "Plain text"],
];

function Btn({ onClick, active, label, children, disabled }: { onClick: () => void; active?: boolean; label: string; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onClick} title={label} aria-label={label} disabled={disabled}
      className={`flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 transition ${active ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"} disabled:opacity-30`}>
      {children}
    </button>
  );
}
const Sep = () => <span className="mx-1 h-5 w-px bg-zinc-200" />;

/**
 * Rich text for pages and posts: headings, lists, quotes, links, inline code,
 * code blocks with a language (highlighted on the site) and images from the media library (S3).
 */
export function RichTextEditor({ value, onChange, placeholder = "Start writing…", tall }: { value: string; onChange: (html: string) => void; placeholder?: string; tall?: boolean }) {
  const [picker, setPicker] = useState(false);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: { languageClassPrefix: "language-", HTMLAttributes: { spellcheck: "false" } } }),
      Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: value || "",
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  useEffect(() => {
    if (editor && value !== editor.getHTML() && !editor.isFocused) editor.commands.setContent(value || "", false);
  }, [value, editor]);
  if (!editor) return null;

  const setLink = () => {
    const url = window.prompt("Link URL", editor.getAttributes("link").href || "https://");
    if (url === null) return;
    if (!url) editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };
  const inCode = editor.isActive("codeBlock");
  const lang = (editor.getAttributes("codeBlock").language as string) || "";
  const setLang = (l: string) => editor.chain().focus().updateAttributes("codeBlock", { language: l || null }).run();

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-300 bg-white focus-within:border-zinc-900">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-zinc-200 bg-white/95 p-1.5 backdrop-blur">
        <Btn label="Paragraph" active={editor.isActive("paragraph")} onClick={() => editor.chain().focus().setParagraph().run()}><Pilcrow size={15} /></Btn>
        <Btn label="Heading" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={16} /></Btn>
        <Btn label="Subheading" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={16} /></Btn>
        <Sep />
        <Btn label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={15} /></Btn>
        <Btn label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={15} /></Btn>
        <Btn label="Strikethrough" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={15} /></Btn>
        <Btn label="Inline code" active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()}><Code size={15} /></Btn>
        <Btn label="Link" active={editor.isActive("link")} onClick={setLink}><LinkIcon size={15} /></Btn>
        <Sep />
        <Btn label="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={15} /></Btn>
        <Btn label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={15} /></Btn>
        <Btn label="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={15} /></Btn>
        <Btn label="Code block" active={inCode} onClick={() => editor.chain().focus().toggleCodeBlock({ language: lang || "ts" }).run()}><SquareCode size={16} /></Btn>
        {inCode && (
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="h-8 rounded-md border border-zinc-300 bg-white px-2 font-mono text-[12px] text-zinc-700" aria-label="Code language">
            <option value="">Auto-detect</option>{CODE_LANGUAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        )}
        <Btn label="Image" onClick={() => setPicker(true)}><ImagePlus size={16} /></Btn>
        <Btn label="Divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={16} /></Btn>
        <span className="ml-auto" />
        <Btn label="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo size={15} /></Btn>
        <Btn label="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo size={15} /></Btn>
      </div>
      <EditorContent editor={editor} className={`cms-editor ${tall ? "[&_.ProseMirror]:min-h-[480px]" : "[&_.ProseMirror]:min-h-[160px]"}`} />
      <Modal open={picker} onClose={() => setPicker(false)} title="Insert an image" wide>
        <p className="mb-4 text-sm text-zinc-500">Upload a new image or pick one from your library. Images are stored in your media storage (S3 by default).</p>
        <MediaLibraryGrid selectable onSelect={(a) => { const alt = window.prompt("Describe the image (alt text)", a.originalName?.replace(/\.[a-z0-9]+$/i, "") || "") ?? ""; editor.chain().focus().setImage({ src: a.url, alt }).run(); setPicker(false); }} />
      </Modal>
    </div>
  );
}
