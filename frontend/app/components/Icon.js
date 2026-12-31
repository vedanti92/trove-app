import {
  Sparkles,
  Plus,
  MessageCircle,
  Files,
  UserRound,
  Paperclip,
  Send,
  X,
  Menu,
  FileText,
  Copy,
  BookOpen,
  Moon,
  Sun,
  ChevronRight,
  Pencil,
  Trash2,
  LogOut,
} from "lucide-react";

const icons = {
  sparkles: Sparkles,
  plus: Plus,
  message: MessageCircle,
  files: Files,
  user: UserRound,
  paperclip: Paperclip,
  send: Send,
  x: X,
  menu: Menu,
  file: FileText,
  copy: Copy,
  "book-open": BookOpen,
  moon: Moon,
  sun: Sun,
  "chevron-right": ChevronRight,
  pencil: Pencil,
  "trash-2": Trash2,
  "log-out": LogOut,
};

export default function Icon({ name, size = 20, ...props }) {
  const IconComponent = icons[name];

  if (!IconComponent) {
    console.warn(`Icon "${name}" does not exist.`);
    return null;
  }

  return (
    <IconComponent
      {...props}
      size={size}
      strokeWidth={1.7}
      aria-hidden="true"
      className={`shrink-0 ${props.className || ""}`}
    />
  );
}
