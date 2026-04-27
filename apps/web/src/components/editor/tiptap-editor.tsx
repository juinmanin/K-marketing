"use client";

import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import { EditorToolbar } from "./editor-toolbar";

const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: "70%",
        parseHTML: (element) =>
          element.getAttribute("width") || element.style.width || "70%",
        renderHTML: (attributes) => ({
          style: `width:${attributes.width};height:auto;max-width:100%;display:block;margin:16px auto;`,
        }),
      },
    };
  },
});

interface TiptapEditorProps {
  content: string;
  onChange?: (html: string) => void;
  editable?: boolean;
}

export function TiptapEditor({
  content,
  onChange,
  editable = true,
}: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
      }),
      ResizableImage.configure({ allowBase64: true, inline: false }),
      Placeholder.configure({
        placeholder: "AI가 생성한 콘텐츠가 여기에 표시됩니다...",
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Underline,
      TextStyle,
      Color,
    ],
    content,
    editable,
    editorProps: {
      attributes: {
        class:
          "prose prose-invert max-w-none min-h-[500px] px-8 py-6 focus:outline-none",
      },
      handleDrop(view, event, slice, moved) {
        // 이미지 드래그앤드롭 처리
        const files = event.dataTransfer?.files;
        if (files?.length && files[0].type.startsWith("image/")) {
          event.preventDefault();
          const reader = new FileReader();
          reader.onload = () => {
            const url = reader.result as string;
            view.dispatch(
              view.state.tr.replaceSelectionWith(
                view.state.schema.nodes.image.create({
                  src: url,
                  alt: files[0].name.replace(/\.[^.]+$/, ""),
                  width: "70%",
                })
              )
            );
          };
          reader.readAsDataURL(files[0]);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor || editor.getHTML() === content) return;
    editor.commands.setContent(content, false);
  }, [content, editor]);

  if (!editor) return null;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-white/[0.06] bg-surface-50">
      <EditorToolbar editor={editor} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

export { useEditor };
