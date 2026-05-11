"use client";

import type { Editor } from "@tiptap/react";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  AlignLeft, AlignCenter, AlignRight,
  Heading1, Heading2, Heading3,
  List, ListOrdered, Image as ImageIcon,
  Undo, Redo, Palette,
} from "lucide-react";
import { clsx } from "clsx";

interface EditorToolbarProps {
  editor: Editor;
}

export function EditorToolbar({ editor }: EditorToolbarProps) {
  const groups = [
    {
      items: [
        { icon: Undo, action: () => editor.chain().focus().undo().run(), active: false, title: "실행 취소" },
        { icon: Redo, action: () => editor.chain().focus().redo().run(), active: false, title: "다시 실행" },
      ],
    },
    {
      items: [
        { icon: Heading1, action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active: editor.isActive("heading", { level: 1 }), title: "제목 1" },
        { icon: Heading2, action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive("heading", { level: 2 }), title: "제목 2" },
        { icon: Heading3, action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: editor.isActive("heading", { level: 3 }), title: "제목 3" },
      ],
    },
    {
      items: [
        { icon: Bold, action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive("bold"), title: "굵게" },
        { icon: Italic, action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive("italic"), title: "기울임" },
        { icon: UnderlineIcon, action: () => editor.chain().focus().toggleUnderline().run(), active: editor.isActive("underline"), title: "밑줄" },
        { icon: Strikethrough, action: () => editor.chain().focus().toggleStrike().run(), active: editor.isActive("strike"), title: "취소선" },
      ],
    },
    {
      items: [
        { icon: AlignLeft, action: () => editor.chain().focus().setTextAlign("left").run(), active: editor.isActive({ textAlign: "left" }), title: "왼쪽 정렬" },
        { icon: AlignCenter, action: () => editor.chain().focus().setTextAlign("center").run(), active: editor.isActive({ textAlign: "center" }), title: "가운데 정렬" },
        { icon: AlignRight, action: () => editor.chain().focus().setTextAlign("right").run(), active: editor.isActive({ textAlign: "right" }), title: "오른쪽 정렬" },
      ],
    },
    {
      items: [
        { icon: List, action: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive("bulletList"), title: "글머리 기호" },
        { icon: ListOrdered, action: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive("orderedList"), title: "번호 목록" },
      ],
    },
    {
      items: [
        {
          icon: ImageIcon,
          action: () => {
            const url = window.prompt("이미지 URL을 입력하세요:");
            if (url) {
              editor
                .chain()
                .focus()
                .setImage({ src: url } as { src: string; width: string })
                .run();
            }
          },
          active: false,
          title: "이미지 삽입",
        },
      ],
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-white/[0.06] bg-surface-100/50 px-3 py-2">
      {groups.map((group, gi) => (
        <div key={gi} className="flex items-center">
          {gi > 0 && (
            <div className="mx-1.5 h-5 w-px bg-white/[0.08]" />
          )}
          {group.items.map((item, ii) => (
            <button
              key={ii}
              onClick={item.action}
              title={item.title}
              className={clsx(
                "rounded-lg p-1.5 transition-all",
                item.active
                  ? "bg-brand-500/20 text-brand-400"
                  : "text-gray-400 hover:bg-white/[0.06] hover:text-gray-200"
              )}
            >
              <item.icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
